/* node scripts/preview.mjs <name> [port] [--build-only]
 *
 * Builds into build/preview/<name>/ (git-ignored, nothing is stamped) and serves it over site/:
 * a file of the preview wins, everything else (index.html, data, audio, fonts) comes from site/.
 * Several can run at once with different names and ports. After a change, stop and start again.
 */
import { createReadStream } from "node:fs"
import { stat } from "node:fs/promises"
import { createServer } from "node:http"
import { dirname, extname, join, resolve, sep } from "node:path"
import { fileURLToPath } from "node:url"
import { build } from "vite"

const web = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const site = resolve(web, "../site")
const args = process.argv.slice(2)
const buildOnly = args.includes("--build-only")
const [name, port = "4600"] = args.filter((a) => !a.startsWith("--"))
if (!name || !/^[\w-]+$/.test(name)) {
  console.error("usage: node scripts/preview.mjs <name> [port] [--build-only]")
  process.exit(1)
}
const out = resolve(web, "../build/preview", name)

await build({ root: web, configFile: join(web, "vite.config.ts"), logLevel: "warn", build: { outDir: out, emptyOutDir: true } })
console.log("built " + out)
if (buildOnly) process.exit(0)

const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".webmanifest": "application/manifest+json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon",
  ".mp3": "audio/mpeg",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
}

async function find(path) {
  for (const base of [out, site]) {
    const file = join(base, path)
    if (file !== base && !file.startsWith(base + sep)) continue
    const info = await stat(file).catch(() => null)
    if (info?.isFile()) return { file, size: info.size }
  }
  return null
}

createServer(async (req, res) => {
  let path
  try {
    path = decodeURIComponent(new URL(req.url, "http://localhost").pathname).replace(/^\/+/, "") || "index.html"
  } catch {
    res.writeHead(400).end()
    return
  }
  const hit = await find(path)
  if (!hit) {
    res.writeHead(404, { "Content-Type": "text/plain" }).end("Not found")
    return
  }
  const headers = { "Content-Type": types[extname(hit.file).toLowerCase()] ?? "application/octet-stream", "Cache-Control": "no-store", "Accept-Ranges": "bytes" }
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? "")
  if (range && (range[1] || range[2])) {
    const start = range[1] ? Number(range[1]) : Math.max(0, hit.size - Number(range[2]))
    const end = range[1] && range[2] ? Math.min(Number(range[2]), hit.size - 1) : hit.size - 1
    if (start > end) {
      res.writeHead(416, { "Content-Range": "bytes */" + hit.size }).end()
      return
    }
    res.writeHead(206, { ...headers, "Content-Range": `bytes ${start}-${end}/${hit.size}`, "Content-Length": end - start + 1 })
    createReadStream(hit.file, { start, end }).pipe(res)
    return
  }
  res.writeHead(200, { ...headers, "Content-Length": hit.size })
  createReadStream(hit.file).pipe(res)
}).listen(Number(port), "127.0.0.1", () => console.log(`http://127.0.0.1:${port}/  (${name})`))
