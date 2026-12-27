# Tarteel interface

React, TypeScript, Vite, Tailwind v4 and shadcn/ui. The design and the plan are in [docs/REDESIGN.md](../docs/REDESIGN.md).

## Commands

Run `npm install` once, then in `web/`:

| Command | What it does |
|---|---|
| `npm run preview -- <name> [port]` | Builds into `build/preview/<name>/` and serves it over `site/`. `--build-only` to skip serving. Use your own name and port |
| `npm run dev` | The same, named `dev`, on port 5173. No hot reload: restart after a change |
| `npm test` | Engine tests (vitest) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run build` | Release: type check, write `site/js/app.js` and `site/css/style.css`, stamp `site/index.html` and `site/sw.js` |

Never edit `site/js/app.js` or `site/css/style.css`: they are build output. `site/css/fonts.css` is written by hand.

## Where things are

| Folder | Contents |
|---|---|
| `src/engine/` | Course data, storage, scheduler, progress, session queue. The learning mechanism: no design here |
| `src/lib/` | Language, router, theme, audio access, toast, `<Rich>` |
| `src/components/ui/` | shadcn, added with `npx shadcn@latest add <name>` (patched: RTL slides and progress, translated close label, no sidebar shortcut) |
| `src/components/tajweed/` | `Verse`, `PlayButtons`, `PlayAllButton`, `SpeedButton`, `RuleChip(s)`, `ColorKeyList`, `RuleCard`, `ProgressRing`, `Noor` |
| `src/components/layout/` | `AppShell`, `FocusShell`, `BottomBar`, `useHideTitle`, `useShellUI` |
| `src/features/` | One folder per screen |

## Adding a string

The key is the English sentence. Call `t("Practice all")`, or `tx("Review {n} cards", { n })`, and add the Arabic to `src/messages/<feature>.ts`. Strings already in `site/js/i18n.js` need nothing. Course text is already in the right language: take it from `getCourse(lang)`, and wrap text that may hold Arabic in `<Rich>`.

## Layout rules

- Browse pages: the shell renders the `h1`; start at `h2`. A page with its own `h1` calls `useHideTitle()`.
- Lesson and session pages render `FocusShell` themselves. `SessionView` does it for you, unless it is already inside one.
- Logical utilities only (`ms-`, `pe-`, `start-`, `text-start`). Arrows get `rtl:rotate-180`.
- Below 1024px, shadcn buttons, inputs, selects, toggles and tabs are at least 44px (see `index.css`).
- No colors but the tajweed ones, `good`/`bad` for answers and `destructive`.
- Short screens (500px high or less) use the `short:` variant; a focus bar too narrow for the color key's name uses `tight:`.
- A sheet or dialog with no address closes with Back: open it through the shell (`useShellUI`), which `useBackToClose` covers.
- In a sitting, controls ignore input for 400 ms after the card or its side changes (`SessionView`). Pass the guarded session down; don't call the engine around it.

## Rules for `audio.js`

`site/js/audio.js` changes the DOM itself (labels, `aria-pressed`, word highlighting), so React must leave those nodes alone.

1. Use `<Verse>` and the buttons in `components/tajweed`. The hooks are `.verse[data-frag]` with `.w[data-w]` words and `.can-tap`, `[data-audio][data-frag]` with a `.t` label, `[data-echo][data-idle]`, `[data-playall][data-idle]`, `[data-speed]`.
2. A play button outside its verse shares an ancestor `.flash`, `.example`, `.sym-detail` or `.card` with it. shadcn's `Card` has no `.card` class: add it only for this.
3. `PlayAllButton` plays the verses inside its closest `.example-group`.
4. A verse's `className` never changes after mount. Don't pass it state.
5. Never render `aria-pressed` from state on play, echo or play-all buttons.
6. Any `dangerouslySetInnerHTML` object must be memoised: React 19 rewrites the node whenever the object changes, which wipes the highlighting.
7. One delegated click listener (in `App`) plays everything. Don't add `onClick` to play, echo or speed buttons.
8. The router stops the audio on every route change. When a sheet or dialog that holds a verse closes, call `getAudio().stop()`.
9. A question side never offers audio or tappable words.
