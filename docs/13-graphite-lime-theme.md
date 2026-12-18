# 13. Graphite & Lime: the chosen theme (dark + light)

**Decision (2026-12-17):** Graphite & Lime (canvas board 9, Bricolage Grotesque) is the main theme for insanedev.in. A light version is required. The site ships both, with a toggle and device-theme detection. This supersedes the Obsidian default proposed in [12](12-recommendations-for-insanedev.md).

Sources: dark values come from the canvas board ([08](08-canvas-palettes.md), [09](09-canvas-fonts.md)). The light values are **derived by me**, starting from the light band that the board already uses for its work section. All contrast ratios are my own WCAG 2.x calculations. The light theme has not been seen in a browser yet.

## 1. Identity

- **Dark is the default personality:** graphite `#111214` with one acid-lime accent `#C6F432`.
- **Light keeps the same structure:** cool off-white and near-black ink. Lime stays the signature, but it moves from "text and outline" to "fill and highlight", because it cannot be read as text on light backgrounds.
- **Font:** Bricolage Grotesque, one family for everything (see section 5).

## 2. Tokens

Use semantic names so components never reference raw hex.

| Token | Dark | Light | Used for |
|---|---|---|---|
| `--bg` | `#111214` | `#F2F3F4` | Page background |
| `--surface` | `#1A1C1F` | `#FFFFFF` | Cards, bento tiles, inputs |
| `--surface-2` | `#26292D` | `#E7E9EB` | Subtle fills, tile borders in dark, chips |
| `--line` | `#33373C` | `#C7CACF` | Decorative hairlines and dividers only |
| `--field-border` | `#70757D` | `#6B7078` | Input, checkbox, toggle borders (must be visible) |
| `--text` | `#F2F3F4` | `#111214` | Headings, body |
| `--text-2` | `#C9CCD1` | `#2B2E33` | Chips, secondary body |
| `--muted` | `#9DA1A8` | `#4B4F55` | Captions, nav, metadata |
| `--accent` | `#C6F432` | `#C6F432` | Lime fill (buttons, highlights, the bento "Experience" tile) |
| `--on-accent` | `#111214` | `#111214` | Text on lime |
| `--accent-text` | `#C6F432` | `#3F5A00` | Accent used **as text** (links, small labels, the lime word in the hero on light) |
| `--ink` | `#F2F3F4` | `#111214` | Solid "ink" pills and the focus ring |
| `--on-ink` | `#111214` | `#C6F432` | Text on ink pills |
| `--ok` | `#4ADE80` | `#15803D` | Success, "Live" status dot |
| `--warn` | `#F4B740` | `#8A5A00` | "In development" or warning text |
| `--error` | `#FF7A7A` | `#B42318` | Form errors |

Notes:

- `--text-2` for light (`#2B2E33`) is my addition; the board has no equivalent. Check it visually.
- `--on-ink` on dark is the inverse pill (light pill, dark text). The board's "Live" pills in the light work band are the case that matters: ink background with lime text.
- Status colours (`--ok`, `--warn`, `--error`) are not on the board. They are proposals chosen to pass contrast.

## 3. Contrast (calculated)

### Dark

| Pair | Ratio | Result |
|---|---|---|
| `--text` `#F2F3F4` on `--bg` | 16.87 | AAA |
| `#C9CCD1` on `--bg` / on `--surface` | 11.64 / 10.60 | AAA |
| `--muted` `#9DA1A8` on `--bg` / on `--surface` | 7.23 / 6.58 | AAA / AA |
| Lime text on `--bg` / on `--surface` | 14.63 / 13.33 | AAA |
| `--on-accent` on lime button | 14.63 | AAA |
| `--field-border` `#70757D` on `--bg` / on `--surface` | 4.04 / 3.68 | passes 3:1 for UI |
| `--line` `#33373C` on `--bg` | 1.56 | decorative only |
| `--ok` `#4ADE80` / `--warn` `#F4B740` / `--error` `#FF7A7A` on `--bg` | 10.76 / 10.44 / 7.42 | AAA |

### Light

| Pair | Ratio | Result |
|---|---|---|
| `--text` `#111214` on `--bg` | 16.87 | AAA |
| `--muted` `#4B4F55` on `--bg` / on white | 7.42 / 8.24 | AAA |
| `--on-accent` on lime button | 14.63 | AAA |
| Lime text on ink pill | 14.63 | AAA |
| **Lime as text on `--bg`** | **1.15** | **fails: never do this** |
| **Lime fill vs `--bg` / white** | **1.15 / 1.28** | **button shape is invisible without an outline** |
| `--accent-text` `#3F5A00` on `--bg` / on white | 7.07 / 7.85 | AAA |
| `--field-border` `#6B7078` on `--bg` / on white | 4.49 / 4.98 | passes 3:1 for UI |
| `--ok` `#15803D` on `--bg` / on white | 4.51 / 5.02 | AA |
| `--warn` `#8A5A00` on `--bg` | 5.33 | AA |
| `--error` `#B42318` on `--bg` | 5.92 | AA |
| Ink focus ring on `--bg` / on lime | 16.87 / 14.63 | AAA |
| `--surface-2` `#E7E9EB` vs `--bg` | 1.10 | not a boundary: use a border or shadow, not fill alone |
| `--line` `#C7CACF` vs `--bg` | 1.48 | decorative only |

Other olive candidates for `--accent-text` on light, if `#3F5A00` looks too dark: `#456000` (6.46 on bg, AA) and `#4D6A00` (5.60, AA). `#5A7A00` fails on `--bg` (4.48).

## 4. Rules for using lime

1. **Dark theme:** lime may be text, border, hover outline or fill.
2. **Light theme:** lime is a fill or highlight only. Anything that is small text, a link or an icon uses `--accent-text` or `--text`.
3. **Primary button, both themes:** lime fill, `--on-accent` text. In light, add a `2px` ink border so the button has a visible edge (or use the ink pill with lime text instead).
4. **Secondary button:** transparent with a `2px` border in `--text` (board uses `#3A3E44` on dark, which is decorative-weight; use `--field-border` or stronger for light).
5. **Highlighted hero word** ("Fully" in "Full-stack. Fully shipped."): lime text in dark. In light, either `--accent-text` or the word on a lime highlighter block with ink text. The highlighter block is the more on-brand choice and keeps the lime visible.
6. **Experience tile** (solid lime in the bento): same in both themes. In light add an ink border or a soft shadow, since lime against `#F2F3F4` is only 1.15:1.
7. **Card hover:** dark uses a lime border and `translateY(-3px)`. Light uses an ink border and the same lift.
8. **Structure in light:** use `2px` ink rules for section dividers (as the board's work band does) and `--line` only for fine inner dividers.
9. **Never rely on `--line` or `--surface-2` fill alone** to mark an interactive area.

## 5. Typography (from the Lime board, [09](09-canvas-fonts.md))

- **Font:** Bricolage Grotesque, variable, axes `opsz 12..96`, `wght 300..800`. Load with `next/font/google`, `display: swap`, only the weights you use (400, 500, 700, 800).
- **Hero h1:** `clamp(52px, 10vw, 148px)`, line-height `.92`, letter-spacing `-0.055em`, weight 700.
- **Section headings:** `clamp(42px, 7vw, 96px)`, `.92`, `-0.055em`, 700.
- **Body:** 21px / 1.55 on desktop. Check that this is not too large on small screens; drop to 18px below ~640px.
- **Logo:** `insanedev` weight 800, `-0.04em`, with a lime `.` (in light, use ink for the dot or a lime dot on a small ink circle, since a lime dot on `#F2F3F4` disappears).
- **Shape language:** pill buttons (54px, 44px in nav, hover scale 1.04), tiles radius 26px, inputs height 56 radius 16.
- Because this is a single quirky grotesque with very tight tracking, test the hero at 320px wide. Tight tracking at 52px can collide on narrow screens.

## 6. Theme toggle behaviour

Requirement from you: both themes, a toggle, and device-theme detection.

- **Three states:** System (default) → Light → Dark. One button cycles through them, with an accessible label such as "Theme: system" and an icon for each state.
- **Detection:** when in System, follow `prefers-color-scheme` and update live if the device setting changes.
- **Persistence:** save the choice in `localStorage` (only when the user picks Light or Dark; System stores nothing or `system`).
- **No flash:** set the theme attribute on `<html>` before first paint with a tiny inline script in the document head. Without it, a dark-mode visitor on a light-default render will see a white flash. Check how the installed Next.js version wants inline head scripts to be written before implementing (see AGENTS.md).
- **Mechanism:** `data-theme="light|dark"` on `<html>`, with CSS custom properties per theme and Tailwind 4 tokens that read them (`@theme inline`). Also set `color-scheme` so native controls and scrollbars match.
- **Optional `?theme=` override** for screenshots and for sharing a specific look.
- **Meta theme-color:** one value per theme (`#111214` and `#F2F3F4`).
- **Images and screenshots:** project screenshots must work on both backgrounds. Prefer screenshots inside a bordered frame so the edge is visible in both.
- **Transitions:** a short colour transition on toggle is fine, but turn it off under `prefers-reduced-motion`.

## 7. Open questions

- The light theme is derived, not designed on the canvas. Ask Claude Design to mock the light variant of board 9, or review it in the first build.
- `--text-2`, status colours and the olive `--accent-text` are proposals.
- The board's "work" section is already a light band on the dark page. Decide whether to keep that band in dark mode as a contrast moment (the board's choice) or make it follow the theme. Keeping it fixed light means it looks identical in both themes and the page has no "pure dark" look.
- Check that the lime-on-graphite look still feels premium and not "gaming" once the real content and project screenshots are in.
