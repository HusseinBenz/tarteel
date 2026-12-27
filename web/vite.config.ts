/// <reference types="vitest/config" />
import { existsSync, readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig, type Plugin } from "vite"

/* The bundle carries no license comments, so the build writes them next to it:
 * every npm package that ends up in app.js, plus Tailwind and tw-animate-css (compiled into the CSS) and shadcn/ui (copied into src/components/ui). */
function licenses(): Plugin {
  const root = fileURLToPath(new URL(".", import.meta.url))
  return {
    name: "third-party-licenses",
    generateBundle(_, bundle) {
      const dirs = new Set(["tailwindcss", "tw-animate-css"].map((n) => join(root, "node_modules", n)).filter(existsSync))
      for (const item of Object.values(bundle)) {
        if (item.type !== "chunk") continue
        for (const id of Object.keys(item.modules)) {
          const dir = /^\0?(.*[\\/]node_modules[\\/](?:@[^\\/]+[\\/])?[^\\/]+)/.exec(id)?.[1]
          if (dir && existsSync(join(dir, "package.json"))) dirs.add(join(dir))
        }
      }
      const entries = new Map<string, string>()
      // Same author and license as its "cn" package.
      entries.set("shadcn/ui components (MIT)", readFileSync(join(root, "node_modules/cn/LICENSE"), "utf8").replace(/\r\n/g, "\n").trim())
      for (const dir of dirs) {
        const pkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf8")) as { name: string; version: string; license?: string }
        const file = readdirSync(dir).find((f) => /^licen[cs]e/i.test(f))
        const text = file ? readFileSync(join(dir, file), "utf8").replace(/\r\n/g, "\n").trim() : `(The package ships no license file; its package.json declares ${pkg.license ?? "none"}.)`
        entries.set(`${pkg.name} ${pkg.version} (${pkg.license ?? "see below"})`, text)
      }
      const body = [...entries].sort(([a], [b]) => a.localeCompare(b)).map(([title, text]) => `${title}\n${"-".repeat(title.length)}\n\n${text}\n`)
      this.emitFile({ type: "asset", fileName: "THIRD-PARTY-LICENSES.txt", source: `Software included in js/app.js and css/style.css.\nFonts, Quran text and recitation have their own terms, listed on the About page.\n\n${body.join("\n")}` })
    },
  }
}

/* One classic script and one stylesheet, at the paths site/index.html already loads, so file://,
 * the ?v= stamps, the service worker and publish_pages.sh keep working. site/ is never emptied. */
export default defineConfig({
  plugins: [react(), tailwindcss(), licenses()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  publicDir: false,
  build: {
    outDir: fileURLToPath(new URL("../site", import.meta.url)),
    emptyOutDir: false,
    copyPublicDir: false,
    cssCodeSplit: false,
    minify: true,
    chunkSizeWarningLimit: 900,
    lib: {
      entry: fileURLToPath(new URL("./src/main.tsx", import.meta.url)),
      formats: ["iife"],
      name: "TarteelApp",
      fileName: () => "js/app.js",
      cssFileName: "css/style",
    },
  },
  test: { include: ["src/**/*.test.ts"], environment: "node" },
})
