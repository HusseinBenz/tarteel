# Graph Report - tarteel  (2026-12-27)

## Corpus Check
- 162 files · ~110,056 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 12 file(s) not represented in the graph (top: .css 6, (none) 5, .webmanifest 1)

## Summary
- 1046 nodes · 3348 edges · 50 communities (42 shown, 8 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 94 edges (avg confidence: 0.89)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `2ff978f9`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- quran_data.py
- curriculum.py
- tajweed/index.ts
- Tarteel Handout: Tajweed at a Glance
- build_anki.py
- sidebar.tsx
- Design system
- SearchDialog.tsx
- audio.js
- CLAUDE.md
- publish_pages.sh
- .claude/CLAUDE.md
- audit_site.cjs
- i18n.js
- Website audit — 1 November 2026
- pathlib
- sw.js
- store.ts
- Architecture
- PracticePage.tsx
- package.json
- globals.d.ts
- messages/index.ts
- i18n.tsx
- components.json
- Button
- useI18n
- Link
- RefSheet.tsx
- compilerOptions
- router.tsx
- preview.mjs
- json
- Tarteel redesign: assessment, architecture, plan
- fragment
- Content guide: adding or changing lessons
- LearnPage.tsx
- Third-party material and licenses
- preview_anki.py
- Tarteel · learn tajweed the friendly way
- clip_window
- data.ts
- react
- Tarteel interface
- dependencies
- theme.ts
- PlayButtons.tsx
- scripts

## God Nodes (most connected - your core abstractions)
1. `useI18n()` - 124 edges
2. `getCourse()` - 84 edges
3. `Button()` - 68 edges
4. `react` - 62 edges
5. `Link()` - 51 edges
6. `getState()` - 39 edges
7. `useStore()` - 33 edges
8. `getAudio()` - 32 edges
9. `lucide-react` - 31 edges
10. `Rich()` - 31 edges

## Surprising Connections (you probably didn't know these)
- `The Quran text and font` --references--> `align_markup()`  [INFERRED]
  docs/ARCHITECTURE.md → tools/quran_data.py
- `Sound and text in step` --references--> `clip_window()`  [INFERRED]
  docs/ARCHITECTURE.md → tools/quran_data.py
- `Two layouts` --references--> `Sidebar()`  [INFERRED]
  docs/REDESIGN.md → web/src/components/ui/sidebar.tsx
- `Contracts` --references--> `rich()`  [INFERRED]
  docs/REDESIGN.md → tools/build_anki.py
- `Components` --references--> `Noor()`  [INFERRED]
  docs/DESIGN-SYSTEM.md → web/src/components/tajweed/Noor.tsx

## Import Cycles
- None detected.

## Communities (50 total, 8 thin omitted)

### Community 0 - "quran_data.py"
Cohesion: 0.13
Nodes (15): align_markup(), chapters(), display_tajweed(), enrich_natural_madd(), _explode(), full_tajweed(), _get(), _is_mark() (+7 more)

### Community 1 - "curriculum.py"
Cohesion: 0.14
Nodes (15): build(), _strip(), check_heavy(), check_idhhar(), check_idhhar_shafawi(), check_lam_allah(), check_qamariyah(), ContentError (+7 more)

### Community 2 - "tajweed/index.ts"
Cohesion: 0.21
Nodes (17): Components, ColorKeyList(), ProgressRing(), Fact(), hasDetails(), hasFacts(), hasLength(), hasNoColor() (+9 more)

### Community 3 - "Tarteel Handout: Tajweed at a Glance"
Cohesion: 0.17
Nodes (11): 10. Your 8 levels, 1. How to study, 2. The color key, 3. Noon sakinah (نْ) and tanween: decided by the next letter, 4. Meem sakinah (مْ), 5. Madd: how long?, 6. Letter rules, 7. Stopping (waqf) (+3 more)

### Community 4 - "build_anki.py"
Cohesion: 0.22
Nodes (8): build(), chips(), deck(), label(), css(), deck_id(), esc(), rich()

### Community 5 - "sidebar.tsx"
Cohesion: 0.10
Nodes (23): AppSidebar(), Brand(), Separator(), SidebarContent(), SidebarContext, SidebarContextProps, SidebarFooter(), SidebarGroup() (+15 more)

### Community 6 - "Design system"
Cohesion: 0.22
Nodes (9): Color, Contrast and layout checks, Controls and motion, Design system, Known gap, Rule colors on these surfaces, Rules that override everything else, Shape, space, layout (+1 more)

### Community 7 - "SearchDialog.tsx"
Cohesion: 0.08
Nodes (54): lucide-react, Command(), CommandDialog(), CommandGroup(), CommandInput(), CommandItem(), CommandList(), Dialog() (+46 more)

### Community 8 - "audio.js"
Cohesion: 0.24
Nodes (20): blobFor(), clearMarks(), describe(), echo(), emit(), finish(), frame(), label() (+12 more)

### Community 12 - "audit_site.cjs"
Cohesion: 0.07
Nodes (56): ar, asked, checkAudio(), checkBack(), checkCards(), checkContent(), checkContrast(), checkControls() (+48 more)

### Community 14 - "Website audit — 1 November 2026"
Cohesion: 0.17
Nodes (12): Found by the review and fixed, Implemented, Language switch fix, Later fixes, Product pass — 16 November 2026, Redesign — 27 December 2026, Remaining gaps, Verification (+4 more)

### Community 15 - "pathlib"
Cohesion: 0.28
Nodes (4): icon(), disc(), u(), main()

### Community 17 - "store.ts"
Cohesion: 0.08
Nodes (46): Toggle(), Step, adopt(), CardState, DayState, defaults(), exportBackup(), importBackup() (+38 more)

### Community 18 - "Architecture"
Cohesion: 0.17
Nodes (12): Accessibility and robustness, Anki deck tree, Architecture, Content model, Curriculum (Levels 0 to 7), Folder layout, Front end, Offline and installation (+4 more)

### Community 19 - "PracticePage.tsx"
Cohesion: 0.07
Nodes (90): How Tarteel teaches, References, What the scheduler does not do, Page(), Card(), Select(), SelectContent(), SelectItem() (+82 more)

### Community 20 - "package.json"
Cohesion: 0.13
Nodes (21): tailwindcss, @tailwindcss/vite, @types/node, @types/react, @types/react-dom, typescript, @vitejs/plugin-react, vitest (+13 more)

### Community 21 - "globals.d.ts"
Cohesion: 0.09
Nodes (5): Course, RecorderEvent, TarteelAudioGlobal, TarteelI18nGlobal, Window

### Community 22 - "messages/index.ts"
Cohesion: 0.14
Nodes (11): about, common, learn, lesson, practice, reference, search, forms() (+3 more)

### Community 23 - "i18n.tsx"
Cohesion: 0.05
Nodes (60): App(), ErrorBoundary, FocusStatus(), ShellUI, ShellUIContext, Toaster(), playAll(), TooltipProvider() (+52 more)

### Community 24 - "components.json"
Cohesion: 0.11
Nodes (18): aliases, components, hooks, lib, ui, utils, iconLibrary, rsc (+10 more)

### Community 25 - "Button"
Cohesion: 0.16
Nodes (25): Layout rules, BottomBar(), FocusShellProps, MoreMenu(), Slot, useInFocusShell(), ColorKeyButton(), LanguageButton() (+17 more)

### Community 26 - "useI18n"
Cohesion: 0.22
Nodes (21): Verse, VerseElement(), VerseProps, AccordionContent(), AccordionItem(), AccordionTrigger(), Frag, Level (+13 more)

### Community 27 - "Link"
Cohesion: 0.28
Nodes (13): FocusShell(), Noor(), RuleCardProps, Lesson, CompleteActions(), CompleteHeading(), CompleteNote(), LessonContext() (+5 more)

### Community 28 - "RefSheet.tsx"
Cohesion: 0.23
Nodes (13): Sheet(), SheetContent(), SheetDescription(), SheetFooter(), SheetHeader(), SheetOverlay(), SheetPortal(), SheetTitle() (+5 more)

### Community 29 - "compilerOptions"
Cohesion: 0.11
Nodes (17): compilerOptions, baseUrl, isolatedModules, jsx, lib, module, moduleResolution, noEmit (+9 more)

### Community 30 - "router.tsx"
Cohesion: 0.18
Nodes (18): AppShell(), Footer(), DESTINATIONS, TabBar(), SidebarProvider(), describe(), getRoute(), listeners (+10 more)

### Community 31 - "preview.mjs"
Cohesion: 0.14
Nodes (9): vite, vite@^8.4.6, args, buildOnly, [name, port = "4600"], out, site, types (+1 more)

### Community 32 - "json"
Cohesion: 0.16
Nodes (8): main(), main(), _digest(), main(), stamp_assets(), stamp(), tajweed_css(), arabic_model()

### Community 33 - "Tarteel redesign: assessment, architecture, plan"
Cohesion: 0.10
Nodes (21): 1. Assessment, 2. Concept, 3. Information architecture, 4. Screens, 5. Technical architecture, 6. Visual system, 7. Plan, Contracts (+13 more)

### Community 34 - "fragment"
Cohesion: 0.24
Nodes (6): fragment(), is_symbol(), plain(), render(), to_html(), verse_pair()

### Community 35 - "Content guide: adding or changing lessons"
Cohesion: 0.25
Nodes (7): Add a lesson, Add an example to a lesson, Colors, Content guide: adding or changing lessons, Keep examples honest: `expect` and `check`, Known limitation, Symbols

### Community 36 - "LearnPage.tsx"
Cohesion: 0.24
Nodes (14): Accordion(), Input(), Progress(), SidebarInput(), entry(), LearnPage(), search(), reveal() (+6 more)

### Community 37 - "Third-party material and licenses"
Cohesion: 0.25
Nodes (7): Interface fonts, Quran text and the Uthmanic Hafs font, Recitation audio, Software, The project's own code and writing, Third-party material and licenses, Visual design

### Community 40 - "Tarteel · learn tajweed the friendly way"
Cohesion: 0.29
Nodes (7): How learning works, Important notes, Knowledge graph (graphify), Publish, Rebuild or extend, Tarteel · learn tajweed the friendly way, Use it

### Community 41 - "clip_window"
Cohesion: 0.24
Nodes (6): cut(), clip_timing(), clip_window(), ffmpeg(), segments(), word_count()

### Community 42 - "data.ts"
Cohesion: 0.18
Nodes (13): Collapsible(), CollapsibleContent(), CollapsibleTrigger(), cache, CardBase, CourseData, Deck, Example (+5 more)

### Community 43 - "react"
Cohesion: 0.35
Nodes (7): class-variance-authority, cn, radix-ui, react, ToggleGroupContext, ToggleGroupItem(), toggleVariants

### Community 44 - "Tarteel interface"
Cohesion: 0.50
Nodes (4): Adding a string, Commands, Rules for `audio.js`, Tarteel interface

### Community 45 - "dependencies"
Cohesion: 0.17
Nodes (12): cmdk, react-dom, tw-animate-css, dependencies, class-variance-authority@^0.7.1, cmdk@^1.1.1, cn@^0.5.2, lucide-react@^1.96.0 (+4 more)

### Community 46 - "theme.ts"
Cohesion: 0.29
Nodes (9): Settings, useIsDesktop(), useMediaQuery(), resolveTheme(), Theme, ThemeSetting, toggleTheme(), useResolvedTheme() (+1 more)

### Community 47 - "PlayButtons.tsx"
Cohesion: 0.56
Nodes (8): Where things are, EchoButton(), escape(), Label(), PlayAllButton(), PlayButtons(), size(), SpeedButton()

### Community 49 - "scripts"
Cohesion: 0.33
Nodes (6): scripts, build, dev, preview, test, typecheck

## Knowledge Gaps
- **8 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Contracts` connect `Tarteel redesign: assessment, architecture, plan` to `build_anki.py`, `router.tsx`?**
  _High betweenness centrality (0.220) - this node is a cross-community bridge._
- **Should `quran_data.py` be split into smaller, more focused modules?**
  _Cohesion score 0.1349206349206349 - nodes in this community are weakly interconnected._
- **Why does `useRoute()` connect `router.tsx` to `Tarteel redesign: assessment, architecture, plan`, `sidebar.tsx`, `SearchDialog.tsx`, `PracticePage.tsx`, `i18n.tsx`, `Button`?**
  _High betweenness centrality (0.218) - this node is a cross-community bridge._
- **Should `curriculum.py` be split into smaller, more focused modules?**
  _Cohesion score 0.14153846153846153 - nodes in this community are weakly interconnected._
- **Why does `rich()` connect `build_anki.py` to `Tarteel redesign: assessment, architecture, plan`?**
  _High betweenness centrality (0.206) - this node is a cross-community bridge._
- **Should `sidebar.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.1006006006006006 - nodes in this community are weakly interconnected._
- **Should `SearchDialog.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.0763000852514919 - nodes in this community are weakly interconnected._