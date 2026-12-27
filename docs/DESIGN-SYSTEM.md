# Design system

The interface is [shadcn/ui](https://ui.shadcn.com/) on its neutral base: ink on white, or light on near-black. The idea behind it: **the only color on screen is tajweed**. When a learner sees a color on a letter, it means a rule.

Tokens live in [`web/src/index.css`](../web/src/index.css), the styles of the learning tools in [`web/src/styles/learning.css`](../web/src/styles/learning.css). Rule colors are separate: they live in [`content/legend.json`](../content/legend.json), and both deliverables generate from that file (the site's copy is `site/css/tajweed.css`). The Anki card CSS in [`tools/build_anki.py`](../tools/build_anki.py) has its own literal values and still follows the earlier visual style.

## Rules that override everything else

1. **No interface color on or near Arabic.** Quran text uses only the neutral ink and the rule colors. The interface has no brand color. The exceptions are right and wrong (`good`, `bad`), always beside an icon and a word, and destructive actions.
2. **Arabic never gets letter spacing.** `letter-spacing` breaks cursive joining. Quran text always uses KFGQPC Hafs with `letter-spacing: 0`; in the Arabic edition tracking is off everywhere.
3. **Interface text goes through `<Rich>`** when it may contain Arabic, so Arabic words get the Mushaf font.
4. **The word being recited is marked behind the letters, never on them.** `.w.now` is a neutral outline (`--word-ring`), with a 10% white tint (`--word-now`) in the dark theme only. In the light theme there is no fill, because a tint would take the weakest rule color (Idgham Shafawi, 3.04:1 on white) below 3:1. A letter's color still means only its rule.
5. **The letters asked about are marked the same way.** `.tj-mark` is a neutral tint (`--hl`) with a 3px line under it (`--mark-line`, 5.9:1 on white and 8.4:1 on the dark page). The letters keep their color.

## Color

Theme is `data-theme` on `<html>`, always `light` or `dark` (the setting may be *system*). `tajweed.css` reads the same attribute.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--background` | `oklch(1 0 0)` | `oklch(0.145 0 0)` | Page |
| `--card`, `--popover` | `oklch(1 0 0)` | `oklch(0.185 0 0)`, `oklch(0.205 0 0)` | Cards, verses; menus and sheets |
| `--foreground` | `oklch(0.145 0 0)` | `oklch(0.985 0 0)` | Text, uncolored Arabic |
| `--muted-foreground` | `oklch(0.5 0 0)` | `oklch(0.73 0 0)` | Secondary text (6.0:1 and 8.3:1 on the page) |
| `--primary` | `oklch(0.205 0 0)` | `oklch(0.922 0 0)` | The one filled button of a screen |
| `--muted`, `--accent` | `oklch(0.97 0 0)`, `oklch(0.955 0 0)` | `oklch(0.245 0 0)`, `oklch(0.269 0 0)` | Notes, hover |
| `--border`, `--input`, `--ring` | grays | white at 12% and 18%, gray | Hairlines, controls, focus |
| `--good` / `--good-soft` | `#14733F` / `#E3F6EA` | `#5FD592` / `#15301F` | Right answer |
| `--bad` / `--bad-soft` | `#B4232A` / `#FDE8E9` | `#FF8A8F` / `#3B1D21` | Wrong answer |

### Rule colors on these surfaces

Measured on 27 December 2026 against the page. Large Arabic needs 3:1.

| Theme | Weakest | Strongest |
|---|---|---|
| Light (white) | Idgham Shafawi 3.04:1; Mutajanisayn 3.25:1; the three grays 3.32:1 | Necessary Madd 14.1:1 |
| Dark | the three grays 6.11:1 (4.37:1 under the recited word's tint) | Idgham Shafawi 13.6:1 |

### Known gap

In the dark theme the madd blues are hard to tell apart and no longer get deeper with length: Natural `#7CB3FF`, Permissible `#A99BFF`, Obligatory `#8499FF`, Necessary `#B6A4FF`. The light theme is fine. Changing them changes what learners memorize, so they were left for a separate decision.

## Type

| Role | Font | Size | Notes |
|---|---|---|---|
| Interface | DM Sans; IBM Plex Sans Arabic in the Arabic edition | 12, 14, 16, 20, 24, 32px | Sentence case, no monospace; counts use `tabular-nums` |
| Quran | KFGQPC Hafs V22 | `clamp(2rem, 6vw, 3.25rem)`; `.sm` 1.5 to 2rem; `.lg` 2.25 to 3.75rem | Line height 2.2 for the marks, `letter-spacing: 0` |

## Shape, space, layout

- Radius `--radius` 10px, with 6, 8 and 14px steps. Hairline borders; the only shadows are the light ones shadcn gives cards, menus and sheets. No gradients, glass or glow. Cards are not nested.
- 4px spacing grid.
- **Browse layout:** from 1024px a 256px sidebar at the inline start and a top bar; below it a top bar and a fixed tab bar with the four destinations.
- **Focus layout** (lesson, sitting): one sticky top bar and one sticky bottom bar, nothing else.
- **Short screens** (500px high or less, a phone held sideways): the top bar is one row, the answer controls are one row, helper text is hidden, and the verse is smaller, so a card's whole verse is visible without scrolling. Tailwind variant `short:`.
- **Narrow focus bar** (360px or less, or short and narrower than 900px): the color key button shows only its icon; its name stays for screen readers. Variant `tight:`.
- RTL uses logical utilities only; arrows and chevrons get `rtl:rotate-180`.

## Components

shadcn: accordion, button, card, collapsible, command, dialog, dropdown menu, input, progress, select, separator, sheet, sidebar, skeleton, tabs, toggle, toggle group, tooltip.

Learning tools, in `web/src/components/tajweed/`:

| Component | What it is |
|---|---|
| `Verse` | A fragment with its surah and verse label; words can be tapped where allowed |
| `PlayButtons`, `PlayAllButton`, `SpeedButton` | Listen, listen and repeat, speed (1×, 0.75×, 0.5×) |
| `RuleChip`, `RuleChips` | A rule's color swatch and name |
| `ColorKeyList` | The color key, in the side sheet and on the Reference page |
| `RuleCard` | Arabic name, letters, length, how to spot it |
| `ProgressRing`, `Noor` | Daily goal; the mascot, on empty and finished screens |

## Controls and motion

- One primary (filled) button per screen. Everything else is outline, ghost or a link. A button names its action ("Review 12 cards").
- Targets at least 44px below 1024px wide. Visible focus outlines. Keyboard hints only where there is a keyboard.
- Motion is short and functional, and off under `prefers-reduced-motion`, except the *listen and repeat* timer, which is information.

## Contrast and layout checks

`tools/audit_site.cjs` measures text against the pixels actually behind it (4.5:1, 3:1 for large text and Arabic), checks every route at 390px and 1280px in both themes and both languages for sideways overflow, and checks that cards fit on sideways phones. The latest numbers are in [`AUDIT.md`](AUDIT.md). It is not a full accessibility audit.
