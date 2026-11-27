# Graph Report - tarteel  (2026-11-27)

## Corpus Check
- 38 files · ~56,322 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 7 file(s) not represented in the graph (top: (none) 3, .css 3, .webmanifest 1)

## Summary
- 338 nodes · 707 edges · 22 communities (17 shown, 5 thin omitted)
- Extraction: 94% EXTRACTED · 6% INFERRED · 0% AMBIGUOUS · INFERRED: 40 edges (avg confidence: 0.88)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `98e79df6`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- quran_data.py
- curriculum.py
- app.sync-conflict-20261122-125033-N4A5472.js
- Tarteel Handout: Tajweed at a Glance
- build_anki.py
- viewHome
- Design system
- app.js
- audio.js
- CLAUDE.md
- publish_pages.sh
- .claude/CLAUDE.md
- audit_site.cjs
- i18n.js
- Website audit — 1 November 2026
- icon
- sw.js
- esc
- Architecture
- How Tarteel teaches
- viewLesson
- viewDeck

## God Nodes (most connected - your core abstractions)
1. `esc()` - 24 edges
2. `startSession()` - 19 edges
3. `viewHome()` - 17 edges
4. `viewLesson()` - 16 edges
5. `render()` - 16 edges
6. `viewPath()` - 15 edges
7. `route()` - 13 edges
8. `build()` - 12 edges
9. `How Tarteel teaches` - 12 edges
10. `viewDeck()` - 11 edges

## Surprising Connections (you probably didn't know these)
- `How Tarteel teaches` --references--> `recall()`  [INFERRED]
  docs/LEARNING.md → site/js/app.js
- `How Tarteel teaches` --references--> `buildQueue()`  [INFERRED]
  docs/LEARNING.md → site/js/app.js
- `How Tarteel teaches` --references--> `goalPanel()`  [INFERRED]
  docs/LEARNING.md → site/js/app.js
- `How Tarteel teaches` --references--> `viewLesson()`  [INFERRED]
  docs/LEARNING.md → site/js/app.js
- `How Tarteel teaches` --references--> `startSession()`  [INFERRED]
  docs/LEARNING.md → site/js/app.js

## Import Cycles
- None detected.

## Communities (22 total, 5 thin omitted)

### Community 0 - "quran_data.py"
Cohesion: 0.07
Nodes (31): The Quran text and font, cut(), main(), fragment_id(), resolve_example(), align_markup(), chapters(), clip_timing() (+23 more)

### Community 1 - "curriculum.py"
Cohesion: 0.07
Nodes (22): main(), build(), _strip(), _digest(), main(), stamp_assets(), stamp(), tajweed_css() (+14 more)

### Community 2 - "app.sync-conflict-20261122-125033-N4A5472.js"
Cohesion: 0.27
Nodes (13): mascot(), startSession(), doGrade(), finish(), next(), onClick(), onKey(), recHTML() (+5 more)

### Community 3 - "Tarteel Handout: Tajweed at a Glance"
Cohesion: 0.06
Nodes (31): Add a lesson, Colors, Content guide: adding or changing lessons, Keep examples honest: `expect` and `check`, Known limitation, Symbols, 10. Your 8 levels, 1. How to study (+23 more)

### Community 4 - "build_anki.py"
Cohesion: 0.22
Nodes (8): build(), chips(), deck(), label(), css(), deck_id(), esc(), rich()

### Community 5 - "viewHome"
Cohesion: 0.26
Nodes (16): learnedIn(), lessonDone(), nextLesson(), normalize(), progressBar(), route(), searchText(), setNav() (+8 more)

### Community 6 - "Design system"
Cohesion: 0.15
Nodes (12): Audit, Color: primitives, Color: semantic, Components, Design system, Glass buttons, Known gap, Rules that override the system (+4 more)

### Community 7 - "app.js"
Cohesion: 0.18
Nodes (22): adopt(), applyTheme(), countStates(), dayKey(), goalPanel(), lastDays(), loadState(), localizeChrome() (+14 more)

### Community 8 - "audio.js"
Cohesion: 0.22
Nodes (21): Add an example to a lesson, blobFor(), clearMarks(), describe(), echo(), emit(), finish(), frame() (+13 more)

### Community 12 - "audit_site.cjs"
Cohesion: 0.11
Nodes (10): ar, assert, data, en, fs, http, path, server (+2 more)

### Community 14 - "Website audit — 1 November 2026"
Cohesion: 0.22
Nodes (9): Implemented, Language switch fix, Later fixes, Product pass — 16 November 2026, Remaining gaps, Verification, Verification, Website audit — 1 November 2026 (+1 more)

### Community 15 - "icon"
Cohesion: 0.28
Nodes (4): icon(), disc(), u(), main()

### Community 17 - "esc"
Cohesion: 0.29
Nodes (14): chipFor(), chips(), colorRows(), echoBtn(), esc(), exampleNote(), labelHTML(), lessonLink() (+6 more)

### Community 18 - "Architecture"
Cohesion: 0.20
Nodes (10): Accessibility and robustness, Anki deck tree, Architecture, Content model, Curriculum (Levels 0 to 7), Folder layout, Offline and installation, Sound and text in step (+2 more)

### Community 19 - "How Tarteel teaches"
Cohesion: 0.33
Nodes (7): How Tarteel teaches, References, What the scheduler does not do, fmtInterval(), grade(), nextInterval(), gradesHTML()

### Community 20 - "viewLesson"
Cohesion: 0.38
Nodes (7): cycleSpeed(), exampleGroup(), finishLesson(), markDone(), saveState(), speedText(), viewLesson()

### Community 21 - "viewDeck"
Cohesion: 0.83
Nodes (4): allowedIds(), buildQueue(), shuffle(), viewDeck()

## Knowledge Gaps
- **5 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `How Tarteel teaches` connect `How Tarteel teaches` to `app.sync-conflict-20261122-125033-N4A5472.js`, `Tarteel Handout: Tajweed at a Glance`, `app.js`, `audio.js`, `viewLesson`, `viewDeck`?**
  _High betweenness centrality (0.355) - this node is a cross-community bridge._
- **Are the 3 inferred relationships involving `startSession()` (e.g. with `How Tarteel teaches` and `onClick()`) actually correct?**
  _`startSession()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **Should `quran_data.py` be split into smaller, more focused modules?**
  _Cohesion score 0.07402031930333818 - nodes in this community are weakly interconnected._
- **Why does `Sound and text in step` connect `Architecture` to `audio.js`, `quran_data.py`?**
  _High betweenness centrality (0.344) - this node is a cross-community bridge._
- **Should `curriculum.py` be split into smaller, more focused modules?**
  _Cohesion score 0.07474600870827286 - nodes in this community are weakly interconnected._
- **Why does `clip_window()` connect `quran_data.py` to `Architecture`?**
  _High betweenness centrality (0.332) - this node is a cross-community bridge._
- **Should `Tarteel Handout: Tajweed at a Glance` be split into smaller, more focused modules?**
  _Cohesion score 0.05689900426742532 - nodes in this community are weakly interconnected._