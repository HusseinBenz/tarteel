# Tarteel redesign: assessment, architecture, plan

> **Implemented** (December 2026). The interface is in [`web/`](../web/README.md) and `site/` is built from it. The text below is the plan as it was written; where the product differs, this list wins.
>
> **Deliberate differences**
>
> - Browse top bar: besides search and the color key it has the language switch, and the theme toggle (desktop) or Settings (narrow screens).
> - Focus top bar: besides exit, title, progress and the color key it has a *More* menu with search, language and theme. Switching language keeps the card, the queue and the answer.
> - At 360px or less, and on short narrow screens, the color key button is only its icon.
> - On a window 500px high or less (a phone held sideways) both focus bars are one row, helper text is hidden and the verse is smaller.
> - A card ignores input for 400 ms after it or its side appears, and ignores held keys.
> - Back closes the color key or search and stays on the screen. Learn returns as it was left.
> - **Today** is at most three steps: due reviews, the next lesson, the daily goal. There is no "Reviews done" step. The goal step never has a button that claims to finish it; when nothing else is left, its button is *Practice more* → Practice. New cards of lessons not yet taken are never suggested here.
> - **The review** (`#/practice/all?mine`) holds cards already met and cards of finished lessons; after the course, everything. Today and Practice show the same title, facts and button for it. Practice also offers new cards from lessons ahead (named as such), *Practice all 527 cards*, and in free mode says *Free practice*.
> - Cards learned are shown per open level on Learn and in total on Today; Practice shows the course total beside *Whole course*.
> - Every lesson step shows the level (a link to it) and the rule's meaning.
> - Card types have one name each everywhere, the skill drills' names. Settings says the choice applies to reviews, levels and lessons; a drill serves its own type.
> - The letters asked about are marked with a tint and a line of about 6:1, not a tint alone.
> - A wrong identify answer in Arabic does not say "try again".
> - Learn's progress header is shown below 1024px; wider screens have it in the sidebar.
> - The session column is 672px wide, not 720px.

Goal, unchanged: **a learner masters the tajweed rules.** The learning mechanism stays (content, audio engine, word timing, scheduler, card types, saved progress). What changes is where things live, how they are reached, and how they look.

## 1. Assessment

| # | Problem today | Effect on a learner |
|---|---|---|
| 1 | Navigation is organized by *feature* (Home, Guided path, Flashcards, Symbols), and the home page asks them to "choose how you like to learn" | They must understand the tool before they can start. Lessons and reviews are one loop, presented as two rival products |
| 2 | "What do I do now?" has several answers: hero buttons, four stat tiles, two path cards, a color strip | No single next step |
| 3 | The path page lists all 52 lessons, fully expanded, with every level's links | About 5,600 px of scrolling on a phone to find one lesson |
| 4 | Each level has a second page that repeats the same lesson list | A detour that adds nothing |
| 5 | A lesson opens on a stack of equal-weight boxes: summary, example, explanation, letters, length, spotting, how-to, tips, slips | About 2,700 px on a phone before the first practice. The rule itself does not stand out |
| 6 | The rule's facts (letters, length, how to spot it) vanish on the examples step, where they are needed | Learners go back and forth between steps |
| 7 | The Flashcards page is mostly a settings form | Preferences outrank practice. There is no way to drill one skill, such as telling similar rules apart |
| 8 | The color key, the most-used reference, sits behind an unlabeled three-dot icon and under "Symbols" | Hard to find at the moment it is needed |
| 9 | Search exists only inside the path page and covers only lessons | No quick "what was iqlab again?" |
| 10 | Backup and offline audio are buried in About; language and theme are in the header; practice options are on Flashcards | Settings live in four places |
| 11 | Uppercase monospace labels, purple glass buttons, black gradient banners | Heavy and technical. Purple also sits next to two rule colors (Ikhfa, Permissible Madd), which weakens the color code being taught |

## 2. Concept

**One loop, one next step.** Learn a rule → hear it → recite it → review it before it fades. The app always knows the next step and shows it first.

**The only color on screen is tajweed.** The interface is neutral: ink on white, or light on near-black. When a learner sees a color, it means a rule. (Exceptions: correct/incorrect feedback, always paired with an icon and a word; destructive actions.)

## 3. Information architecture

Four destinations, each answering one question the learner has:

| Destination | Question | Contains |
|---|---|---|
| **Today** `#/` | What do I do now? | Today's plan (review → next lesson), goal, streak |
| **Learn** `#/learn` | Where am I in the course? | 8 levels as an accordion; the current one open |
| **Practice** `#/practice` | How do I get better at this? | Review session, skill drills, practice by level |
| **Reference** `#/reference` | What does this mean? | Rules, Signs, Colors, in tabs |

Secondary: **Settings** `#/settings` (language, theme, practice, audio, backup, offline: all in one place) and **About** `#/about`.

Available everywhere: **search** (Ctrl/⌘ K: lessons, signs, colors, pages, in English or Arabic) and the **color key** (a labeled button that opens a side sheet without leaving the lesson or card).

### Routes

| Route | View | Old route that redirects here |
|---|---|---|
| `#/` | Today | |
| `#/learn`, `#/learn/N` | Course, with level N open | `#/path`, `#/level/N` |
| `#/lesson/ID`, `#/lesson/ID/learn\|see\|try` | Lesson (focus layout) | same |
| `#/practice` | Practice hub | same |
| `#/practice/DECK` | Session (focus layout) | same |
| `#/practice/drill/T` | Skill drill, T in `r i c s k` (focus layout) | |
| `#/reference`, `#/reference/rules` | Rules | |
| `#/reference/signs`, `#/reference/signs/ID` | Signs | `#/symbols`, `#/symbols/ID` |
| `#/reference/colors` | Colors | `#/colors` |
| `#/settings`, `#/about` | | `#/about` same |

Redirects use `location.replace`, so Back works. Unknown routes go to Today.

### Two layouts

- **Browse** (Today, Learn, Practice, Reference, Settings, About). Desktop ≥ 1024px: shadcn `Sidebar` at the inline start (brand, 4 destinations, course progress; Settings and About in its footer) and a slim top bar (page title, search, color key). Below 1024px: top bar with brand, search and color key; fixed bottom tab bar with the 4 destinations; Settings reachable from the top bar.
- **Focus** (lesson, session). No sidebar, no tab bar, no footer. One top bar: exit ✕, title, progress, color key. Nothing competes with reciting.

## 4. Screens

### Today
- **Returning:** one card, "Today's plan", an ordered list of at most three steps: 1 *Review N cards*, 2 *Next lesson: X* (with its Arabic name and level), 3 *Reach today's goal* (n/goal). Finished steps are checked. The first unfinished step has the page's only primary button. Beside it (below on phones): goal ring, streak, 7-day strip, recall this week. Below: the current level's lessons as a compact strip with "You are here".
- **New visitor:** heading, one sentence, a live playable verse (`001001_001-004`, `play: true`) and one primary button, *Start the first lesson*. Secondary link: *I already know some tajweed* → Learn. Then the loop in three short lines (Meet the rule / Hear it / Recite, then review). No stat tiles.
- **Course complete:** the plan offers review and points to Learn.

### Learn
- Header: "x of 52 lessons" with a progress bar and a filter input `#lesson-search` (both languages, as today).
- 8 levels in an accordion. Closed row: number, title, tagline, x/y, state (done / here / not started). The current level, or the N from the URL, is open and scrolled into view. Open: intro, lesson rows (state, title, Arabic, meaning), and one *Practice this level* button. While filtering, matching levels open and non-matching lessons hide. Nothing is locked.
- Replaces the level page.

### Lesson (focus)
- Top bar: exit (→ `#/learn/LEVEL`), lesson title, and the 3 steps as a stepper: **Learn · Listen · Practice** (`/learn`, `/see`, `/try`).
- **Rule card**, always beside the content on desktop (sticky, inline end) in Learn and Listen, and a collapsible at the top on phones in Listen: Arabic name, letters, length, how to spot it, color chips (or "This rule has no color in the Mushaf: you spot it by its letters.").
- **Learn:** title, meaning, the one-sentence summary large; then *Hear it first* (first example); then *How it works* (explain) and *How to do it* (how). *Tips* and *Common slips* follow in a two-item accordion. All existing text is kept.
- **Listen:** short instruction, *Play all*, examples as verse cards (one column on phones, two when wide); showcase in a "More examples (n)" collapsible.
- **Practice:** the session, then *Lesson complete* with one primary action: next lesson.
- Bottom bar (sticky): Back / Continue, naming the next step.

### Practice
- **Review** card first: due + new counts, one primary button → `#/practice/all`. When nothing is due, it says when to come back and offers *Practice anyway*.
- **Train one skill:** 5 tiles → `#/practice/drill/T`: Recite (r), Tell rules apart (i), Know the rules (c), Read the signs (s), Know the colors (k). A scope switch, *My lessons* / *Whole course*, applies to r, i, c. *My lessons* = cards of finished lessons plus cards already graded; default when at least one lesson is done.
- **By level:** a select and a button → `#/practice/level-N`. Not a list of decks: deck listings were deliberately removed earlier. The words "deck" and "Anki" do not appear in the interface.
- Preferences are not on this page: a small *Practice settings* link → Settings.

### Session (focus)
- Top bar: exit, thin progress bar, done/total, color key. The card is centered. The answer controls sit in a bar at the bottom, within thumb reach.
- Behavior is exactly today's: all five card types, recording, autoplay, keys Space / 1–4 / P, "Again" returning after 3 cards, summary with *Continue with n more*.
- Grades: four equal buttons with the next interval. No color fill; the label and interval carry the meaning.

### Reference
- Tabs Rules / Signs / Colors, with a filter input shared by all three.
- **Rules:** all lessons of levels 0–6 grouped by level: name, Arabic, summary, letters, length. A row opens a side sheet with the rule card, one playable example, and *Open the lesson*.
- **Signs:** grid by group; a tap opens a side sheet with name, meaning, action, playable example, note.
- **Colors:** swatch, name, Arabic, short text → lesson. Shares its component with the color key sheet.

### Settings
Sections: Language · Appearance (light / dark / system) · Practice (card types, order, new per day, daily goal) · Audio (speed, autoplay) · Your data (export, import) · Offline audio (only when a service worker controls the page). Every change applies at once.

## 5. Technical architecture

```
web/                     NEW: source of the interface (React, TypeScript, Vite, Tailwind v4, shadcn/ui)
  src/engine/            the existing mechanism, ported 1:1 from site/js/app.js. No JSX, no design
  src/components/ui/     shadcn components (CLI-generated)
  src/components/tajweed/  Verse, PlayButtons, RuleChip, ... shared learning tools
  src/components/layout/   AppShell, FocusShell, AppSidebar, TopBar, TabBar
  src/features/          today, learn, lesson, practice, session, reference, settings, about, search
  src/messages/          one file of new Arabic strings per feature
  build → site/js/app.js (one classic IIFE script) + site/css/style.css
site/                    still the deployable folder
```

**Untouched:** every file in the repository root, `content/`, `dist/`, all Python in `tools/`, `site/data/`, `site/audio/`, `site/fonts/`, `site/img/`, `site/css/tajweed.css`, `site/js/audio.js`, `site/js/i18n.js`, `site/sw.js` except its stamped versions.

**Why this shape.** shadcn/ui needs React and a build. Emitting one classic script and one stylesheet at the existing paths means `file://` use, the `?v=` stamping, the service worker's precache and `publish_pages.sh` all keep working unchanged.

**State.** Same key `tarteel.v1`, same shape. Existing learners keep everything.

### Contracts

`src/engine/` (pure; no DOM except where stated):

```ts
// data.ts      types for Course, Level, Lesson, Frag, Card, Deck, Sign, Legend
//              getCourse(lang): { D, legend, cardById, deckById, symById, lessonOrder }
// store.ts     state S in tarteel.v1: adopt/load/save as today; useStore() re-renders on change (useSyncExternalStore)
//              actions: updateSettings(patch), markSeen(id, step), markDone(id), importBackup(json): boolean, exportBackup()
// srs.ts       state, nextInterval, fmtInterval, grade, countStates, allowedIds, buildQueue, learnedIn,
//              reviewsToday, streak, recall, lastDays, freshLeft
// progress.ts  lessonDone, nextLesson, currentLevel, isReturning, drillIds(type, scope)
// session.ts   useSession(ids, { more? }) → { card, frag, phase: 'front'|'answer'|'done', order, answered, done, total,
//              again, firstTry, moreCount, reveal, answer(id), grade(g), continueIdentify, restart, more }
//              Same queue logic as startSession(): Again re-inserts at min(3, queue.length) and does not advance `done`.
```

`src/lib/`: `i18n.tsx` (`useI18n() → { lang, dir, t, tx, setLang }`; `t` calls `window.TarteelI18n.text`, so `site/js/i18n.js` stays the main dictionary; new strings are added with `Object.assign(TarteelI18n.messages, …)` from `src/messages/*.ts`), `router.tsx` (`useRoute()`, `<Link to>`, redirects), `theme.ts`, `rich.tsx` (`<Rich>`: Arabic runs get the Mushaf font, as `rich()` does today).

`src/components/tajweed/`:

```tsx
<Verse frag={f} html? play? echo? tap? gloss? note? size="sm|md|lg" />
<PlayButtons frag={f} big? echo? />   <PlayAllButton />   <SpeedButton />
<RuleChip id="iqlab" />   <RuleChips ids />   <ColorKeyList onNavigate? />   <Noor size />
<ProgressRing value label />   <RuleCard lesson />
```

`src/features/session/SessionView.tsx`:

```tsx
<SessionView ids={string[]} exitHref={string} title={string} more?={() => string[]} onFinish?={() => void} footer?={ReactNode} />
```

### Rules for working with `audio.js`

`audio.js` changes the DOM itself (labels, `aria-pressed`, word highlighting). React must leave those nodes alone:

1. Keep its hooks: `.verse[data-frag]` with `.w[data-w]` words inside (`TarteelAudio.words(html, n)` via `dangerouslySetInnerHTML`), and `.can-tap`; play button `[data-audio][data-frag]` with a `.t` label; `[data-echo][data-idle]`; `[data-playall][data-idle]`; `[data-speed]`. A play button outside its verse must share an ancestor `.flash`, `.example`, `.sym-detail` or `.card` with it. `is-playing`, `is-turn`, `--turn`, `.w.now`, `.w.said`, `--p` are set by the engine and styled in CSS.
2. `Verse` is `React.memo`. Its `className` never changes after mount, and its word HTML comes from `useMemo`.
3. Never render `aria-pressed` from React state on play, echo or play-all buttons; render `"false"` once.
4. One delegated click listener on `document`, in the shell, routes `[data-audio]`, `[data-echo]`, `[data-speed]` and tapped words, as in today's `app.js`.
5. Call `TarteelAudio.stop()` on every route change and when a sheet that contains a verse closes. `<audio id="player">` stays in `site/index.html`.
6. A question side never exposes audio or tappable words.
7. shadcn `Card` does not carry the class `card`; add `card` only where rule 1 needs it.

### Hooks kept for the browser audit

`#app`, `#btn-language`, `#btn-theme`, `#lesson-search`, `#search-empty`, `#practice-settings` with `.toggle[data-type|data-mode|data-new|data-goal|data-autoplay]` and `aria-pressed`, `#backup-export`, `#backup-import`, `#backup-file`, `#offline-save`, `.lesson-link`, `.flash`, `.session-top .count`, `.grades`, `[data-act]`, `[data-grade]`, `[data-opt]`, `.summary`, `.toast`, `.example`, `.example-extra`.

## 6. Visual system

- **shadcn/ui, neutral base.** Standard tokens. Light: white background, near-black `--primary`. Dark: near-black background, near-white `--primary`. Theme is driven by `data-theme` on `<html>`, always resolved to `light` or `dark`, because `tajweed.css` uses it (`@custom-variant dark (&:where([data-theme=dark], [data-theme=dark] *))`).
- No purple, no gradients, no glass, no glow, no emoji, no uppercase tracking on labels, no decorative icons. `site/css/glass-buttons.css` is no longer linked, because it restyles every button; the file stays, since another repository syncs it.
- **Type:** DM Sans for the interface, IBM Plex Sans Arabic in the Arabic edition, KFGQPC Hafs for all Quran text. No monospace; use `tabular-nums` for counts. Scale 12 / 14 / 16 / 20 / 24 / 32. Quran text at `clamp(2rem, 6vw, 3.25rem)`, line-height 2.2, `letter-spacing: 0`.
- **Hierarchy:** one primary button per screen. Everything else is `outline`, `ghost` or a link. Do not put cards inside cards.
- **Space:** content max width 1040px (browse), 720px (session), 1120px (lesson with rule card). 4px grid.
- **Arabic letters** are never colored by the interface, only by rule classes (`tj-*`, `bg-*`). `.w.now` is a neutral outline, plus a 10% white tint in dark only (see DESIGN-SYSTEM.md for the contrast reason).
- **Phone:** targets at least 44px; no horizontal scroll at 320px; safe-area insets on fixed bars.
- **RTL:** only logical utilities (`ms-`, `pe-`, `start-`, `text-start`); arrows and chevrons get `rtl:rotate-180`; Radix `DirectionProvider`.
- Contrast ≥ 4.5:1, visible focus, `prefers-reduced-motion` respected.

**Copy:** plain and short, sentence case. Name the action on the button ("Review 12 cards", not "Go"). Every new English string needs Arabic in `src/messages/<feature>.ts`.

## 7. Plan

| Phase | Work | Owns (writes only here) |
|---|---|---|
| 0 Foundation | Scaffold, engine port, i18n/router/theme, both layouts, shared tajweed components, stubs for every feature, preview script | `web/` (all), `site/index.html`, `site/css/fonts.css`, build output |
| 1a | Today, Learn | `features/today`, `features/learn`, `messages/{today,learn}.ts` |
| 1b | Lesson | `features/lesson`, `components/tajweed/RuleCard.tsx`, `messages/lesson.ts` |
| 1c | Practice, Session | `features/practice`, `features/session`, `messages/{practice,session}.ts` |
| 1d | Reference, search, Settings, About, color key sheet | `features/{reference,search,settings,about}`, `messages/{reference,search,settings,about}.ts` |
| 2 | Release build, `tools/audit_site.cjs` brought to the new structure, docs | `site/` output, `tools/audit_site.cjs`, `docs/` |
| 3 | Independent review in both languages, both themes, phone and desktop | |

**Done means:** every old route still leads somewhere sensible; existing progress loads unchanged; the audit passes; no text is lost from any lesson.
