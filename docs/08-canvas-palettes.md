# 08. Canvas Research: Color Palettes

Source: the Claude Design canvas "insanedev.in: Freelancer site concepts" (link in [07-sources.md](07-sources.md)). It holds 32 artboards. 31 of them show the same freelancer homepage (hero, stack, services, work, case studies, process, contact) in a different visual treatment, so they are 32 palette-and-font options for one site.

## How this was extracted

- Each artboard uses inline hex values, not named tokens. I counted the most-used hex values per board and read the `linear-gradient()` strings.
- The **role** of each color (background, text, muted, accent) is inferred from usage and position, so treat the exact role as a close reading, not a spec. Hex values are exact.
- Contrast ratios are my own WCAG 2.x calculations from those hex values. "Accent as text" is the accent I picked as primary, and some boards use their accent only for fills or gradients, where that column does not apply.
- The canvas has no flows or pages defined (`pages` is empty), so I could not tell which "play" the link's `#play-...` anchor refers to. I covered all 32 boards instead.

## Summary

| Group | Boards | Character |
|---|---|---|
| Dark, single accent | 1 Obsidian, 4 Terminal, 6 Emerald & Brass, 8 Midnight, 9 Graphite & Lime, 12 Ember Noir | Developer-tool feel, one strong accent |
| Dark, signature gradient | 13 Sunset, 14 Borealis, 16 Citrus, 17 Rosé Metallic, 19 Jade & Gold, 20 Copper Patina, 21 Neon | More expressive, gradient used on headline or hairline |
| Light, editorial or neutral | 2 Ivory, 3 Swiss, 5 Aurora Light, 7 Sage, 10 Blush & Plum, 11 Arctic | Warm paper tones or cool neutrals |
| Light, gradient | 15 Orchid, 18 Glacier, 22 Prism | Pastel or spectrum gradient on white |
| Light, two-tone | 23 Cobalt Sky, 24 Meadow, 25 Raspberry, 26 Platinum, 27 Mocha Honey, 28 Indigo Ink, 29 Sage Mist, 30 Denim Cream, 31 Blush Rose Gold, 32 Forest Moss | One hue family from deep to pale, with a tinted off-white background |

13 boards are dark, 19 are light.

## All 32 palettes

Hex values are exact. The first column is the board's position on the canvas.

### Dark boards

| # | Name | Background | Text | Muted | Accent / signature | Other |
|---|---|---|---|---|---|---|
| 1 | Obsidian | `#07080A` | `#EDEEF0` | `#A4A8B3`, `#8A8F9C` | Violet `#8B7BFF` (logo gradient `#8B7BFF` to `#4B3FD6`) | Card `#0D0F14` / `#101218`, border `#1D2028`, status green `#4ADE80`, amber `#F4B740`. Headline fades `#FFFFFF` to `#8D92A3` |
| 4 | Terminal Teal | `#222831` | `#EEEEEE` | `#B5BAC2`, `#8E949E` | Teal `#00ADB5` | Surface `#393E46`, deeper `#1A1F26`, `#10161C`. Window dots `#FF5F57` `#FEBC2E` `#28C840`. This is the "Color Hunt" four-color set (`#222831`, `#393E46`, `#00ADB5`, `#EEEEEE`) |
| 6 | Emerald & Brass | `#0E2A25` | `#F1E9D6` | `#CFC6AE` | Brass `#C8A15A` (dark brass `#8A6A28`) | Surface `#12332D`, line `#2E5249` |
| 8 | Midnight Blue | `#0A1428` | `#E8EEF8` | `#A9B7CF`, `#8394B0` | Ice blue `#8FD0FF`, blue `#3C82FF` | Surface `#0D1B36`, green `#6EE7A8` |
| 9 | Graphite & Lime | `#111214` | `#F2F3F4` | `#9DA1A8` | Acid lime `#C6F432` | Surface `#1A1C1F`, line `#33373C` |
| 12 | Ember Noir | `#0A0908` | `#F4EFEA` | `#B8AEA6` | Ember `#FF6A3D` to amber `#FFB347` | Surface `#141110`, line `#2A2522` |
| 13 | Sunset Ribbon | `#140B10` | `#FBEFE9` | `#C9B3AE` | Magenta `#D6306B` > coral `#FF6B4A` > amber `#FFB23E` > gold `#FFE08A` | Surface `#1B1015`, line `#4A2A33` |
| 14 | Borealis | `#07111A` | `#E6F1F5` | `#9DB4BF` | Green `#3DDC97` > teal `#19B5C4` > blue `#3A7BFF` > violet `#8B5CF6` | Lighter set `#7BE7B5`, `#5B8DFF`, `#A78BFA` for text on dark |
| 16 | Citrus Burst | `#121212` | `#F5F5F0` | `#B5B5AE` | Lime `#A3E635` > yellow `#FACC15` > orange `#FB923C` > red `#EF4444` | Surface `#1B1B1B`, line `#2B2B2B` |
| 17 | Rosé Metallic | `#1A0F1E` | `#F6E9EC` | `#CDB6C2` | Blush `#F7C6B6` > rose `#E8A0A8` > mauve `#C98AB0` > plum `#A67BC0` | Surface `#22142A`, line `#3A2543` |
| 19 | Jade & Gold | `#06130F` | `#E8F2EC` | `#A5BDB1` | Emerald `#0B9B72` > jade `#2FBF8F` > lime `#BFD96A` > gold `#E4C25A` > champagne `#F3E2A9` | Surface `#0C1E18`, line `#1B3A2F` |
| 20 | Copper Patina | `#1B1714` | `#F1E8DD` | `#BDB0A3` | Copper `#B8613A`/`#E08A5B` > sand `#F1D3A8` > sage `#8FB8A0` > teal `#2F7F86` | Surface `#241E1A`, line `#3A312B` |
| 21 | Neon Spectrum | `#07060F` | `#ECEAF8` | `#A9A6C4` | Cyan `#00E5FF` > blue `#3D5AFE` > violet `#B14CFF` > pink `#FF2E93` | Surface `#0E0C1A`, line `#2B2850` |

### Light boards: editorial, neutral and gradient

| # | Name | Background | Text | Muted | Accent / signature | Other |
|---|---|---|---|---|---|---|
| 2 | Ivory Editorial | `#F4F0E8` | `#16140F` | `#3F3A2D`, `#5E5848` | Vermilion `#C23B14`, coral `#E8795A` | Surface `#EBE5D8`, line `#DDD5C3`, green `#2F8F4E` |
| 3 | Swiss Signal | `#EFEFEA` | `#0A0A0A` | `#3A3A38` | Cobalt `#2B3CFF`, periwinkle `#7B87FF` | Line `#C9C9C2` |
| 5 | Aurora Light | `#FBFBFD` | `#1D1D1F` | `#55555C` | Indigo `#5E5CE6` to peach `#FF8A5B` | Violet `#8E7BFF`, line `#E3E3EA`, peach tint `#FFF2EC` |
| 7 | Sage | `#EEF1EC` | `#17211D` | `#55625C` | Forest `#2F5D50` | Sage tints `#A9CDBE` `#C9DDD3` `#CFE3D8`, warm `#E6DCC8`, blue `#D8DFF0`, card `#F9FAF7` |
| 10 | Blush & Plum | `#F8EEEB` | `#3B1F3A` | `#5C4259` | Terracotta `#9A5242`, peach `#F0C3B6`, lilac `#D9C2D6` / `#C9A3C7` | Plum `#6B476B`, `#4A2849` |
| 11 | Arctic | `#F6F8FA` | `#0F1B2D` | `#44546A` | Teal `#0B7285` (deep `#095968`, light `#6CCBD8`) | Line `#DDE3EA`, green `#1B7F3B` |
| 15 | Orchid Haze | `#FBF8FF` | `#231A33` | `#5E5270` | Violet `#6D28D9` > magenta `#C026D3` > pink `#E0447F`/`#F472B6` > peach `#FDBA8C` | Tints `#F1E6FB`, `#EADFF5` |
| 18 | Glacier Iridescent | `#FFFFFF` | `#14182B` | `#4A5070` | Pastel `#BFE3FF` > `#B7C8FF` > `#CDB6FF` > `#F9BFE4` > `#FFD9C2`. Strong: `#3E8CE0` > `#6A7BF0` > `#9A68F0` > `#E05CB4` > `#F08A4B` | Dark surface `#26304F` |
| 22 | Prism | `#FFFFFF` | `#0E0E10` | `#4A4A50` | Spectrum hairline `#FF5C5C` > `#FF9F43` > `#FFD93D` > `#3DDC84` > `#35A7FF` > `#8B5CF6` > `#FF5CC8` | Neutrals `#E7E7E7`, `#D4D4D8`, `#FAFAFA` |

### Light boards: two-tone

| # | Name | Background | Text | Muted | Deep to pale ramp | Other |
|---|---|---|---|---|---|---|
| 23 | Cobalt Sky | `#F4F8FF` | `#0B1B3A` | `#51607F` | `#1E3A8A` > `#2563EB` > `#38BDF8` > `#BAE6FD` | Tints `#C7DBFF`, `#C9D8F2` |
| 24 | Meadow | `#F6FBF4` | `#12281B` | `#4F6657` | `#14532D` > `#22A559` > `#6EE7A0` > `#D1FAE5` | Tints `#DCEBDD`, `#C5DFCB` |
| 25 | Raspberry | `#FFF8F9` | `#2A0F18` | `#6B4350` | `#9F1239` > `#E11D48` > `#FB7185` > `#FECDD3` | Tint `#F1D5DB` |
| 26 | Platinum | `#FAFAFA` | `#111214` | `#52555C` | `#111827` > `#374151` > `#6B7280` > `#9CA3AF` > `#D1D5DB` > `#E5E7EB` | Metallic gradient mixes the greys |
| 27 | Mocha Honey | `#FBF7F1` | `#2B1D14` | `#6B584A` | `#4A3426` > `#8B5E3C` > `#C9955E` > `#EBD3B0` | Tints `#F3E6D2`, `#DCC9AE` |
| 28 | Indigo Ink | `#F6F6FF` | `#14123A` | `#55537E` | `#312E81` > `#4F46E5` > `#818CF8` > `#C7D2FE` | Tint `#D4D6F5` |
| 29 | Sage Mist | `#FBFCFA` | `#16231C` | `#4D5E54` | Pastel `#A8C5B1` > `#B9D3C8` > `#C4D6E6` > `#B6C7E0` > `#DDE8D8`. Deep `#2F6B50` > `#3A7A74` > `#4C6FA6` | |
| 30 | Denim Cream | `#FBF7EE` | `#1C2535` | `#566075` | `#1F3A68` > `#3B5B92` > `#6C8CC0`, gold `#C9A227` / `#E6C95A` | Tint `#B7C8E4`, line `#E6DDC8` |
| 31 | Blush Rose Gold | `#FFF8F6` | `#3A1F26` (about) | `#7A5A62` | `#8E4A55` > `#B76E79` > `#E3A5A0` > `#F5CFC4` | Line `#E8CFCB`. Text could be `#2E1218` |
| 32 | Forest Moss | `#F5F8F2` | `#14261B` (about) | `#4A5F51` | `#1F3D2B` > `#3F7D58` > `#8DB596` > `#D9E8D3` | Tints `#DDE7D8`, `#C8D8C2` |

## Contrast (WCAG 2.x, calculated)

Thresholds: 4.5:1 for body text (AA), 7:1 (AAA), 3:1 for large text and UI.

| Theme | Text on bg | Muted on bg | Accent as text on bg |
|---|---|---|---|
| 1 Obsidian | 17.3 AAA | 8.4 AAA | 6.1 AA |
| 2 Ivory | 16.2 AAA | 6.2 AA | 4.7 AA |
| 3 Swiss | 17.2 AAA | 9.9 AAA | 5.7 AA |
| 4 Terminal | 12.8 AAA | 7.6 AAA | 5.4 AA |
| 5 Aurora Light | 16.3 AAA | 7.2 AAA | 4.9 AA |
| 6 Emerald & Brass | 12.6 AAA | 9.0 AAA | 6.3 AA |
| 7 Sage | 14.5 AAA | 5.6 AA | 6.6 AA |
| 8 Midnight | 15.8 AAA | 9.1 AAA | 11.0 AAA |
| 9 Graphite & Lime | 16.9 AAA | 7.2 AAA | 14.6 AAA |
| 10 Blush & Plum | 12.8 AAA | 7.7 AAA | 5.0 AA |
| 11 Arctic | 16.2 AAA | 7.2 AAA | 5.2 AA |
| 12 Ember Noir | 17.4 AAA | 9.1 AAA | 7.0 AA (just under 7) |
| 13 Sunset | 17.2 AAA | 9.7 AAA | 6.9 AA |
| 14 Borealis | 16.5 AAA | 8.8 AAA | 7.7 AAA |
| 15 Orchid | 15.8 AAA | 6.8 AA | 6.8 AA |
| 16 Citrus | 17.1 AAA | 9.1 AAA | 12.2 AAA |
| 17 Rosé Metallic | 15.7 AAA | 9.8 AAA | 8.9 AAA |
| 18 Glacier | 17.6 AAA | 7.9 AAA | **3.7 large text only** |
| 19 Jade & Gold | 16.6 AAA | 9.5 AAA | 11.0 AAA |
| 20 Copper Patina | 14.7 AAA | 8.4 AAA | 6.7 AA |
| 21 Neon | 17.0 AAA | 8.6 AAA | 13.1 AAA |
| 22 Prism | 19.3 AAA | 8.8 AAA | **4.2 large text only** (violet as text) |
| 23 Cobalt Sky | 16.0 AAA | 5.9 AA | 4.9 AA |
| 24 Meadow | 14.9 AAA | 5.9 AA | 4.8 AA |
| 25 Raspberry | 17.0 AAA | 7.9 AAA | **4.5 borderline** |
| 26 Platinum | 18.0 AAA | 7.2 AAA | 9.9 AAA |
| 27 Mocha Honey | 15.3 AAA | 6.3 AA | 5.2 AA |
| 28 Indigo Ink | 16.6 AAA | 6.7 AA | 5.9 AA |
| 29 Sage Mist | 15.8 AAA | 6.7 AA | 6.1 AA |
| 30 Denim Cream | 14.4 AAA | 5.9 AA | 6.3 AA |
| 31 Blush Rose Gold | 14.3 AAA | 5.8 AA | **3.6 large text only** (rose gold as text) |
| 32 Forest Moss | 14.8 AAA | 6.4 AA | 4.6 AA |

Notes:
- Every board's main text and muted text pass AA. The weak spots are accents used as small text: Glacier, Prism, Raspberry and Blush Rose Gold. For those, use the deep end of the ramp for text and keep the light end for fills and decoration.
- Bright accents on dark (lime, cyan, amber, mint) pass easily, but the reverse is not true: **dark text on a bright accent button** needs checking. Obsidian pairs `#0A0A12` on `#8B7BFF`.
- Ember's accent is a hair under the 7:1 line, so treat it as AA.

## Patterns across the 32

1. **Backgrounds are never pure black or pure white on most boards.** Dark ones sit at `#06`-`#1B` with a hue tint (navy, green, plum, brown). Light ones are tinted off-whites (`#F4F0E8`, `#F5F8F2`, `#FBF7EE`). Only Glacier and Prism use `#FFFFFF`.
2. **Text is tinted to match the background**, not neutral. Dark boards use `#E8EEF8` on navy, `#F1E9D6` on green, `#F6E9EC` on plum. Light boards use deep tinted ink (`#0B1B3A`, `#14123A`, `#2A0F18`) instead of black.
3. **Muted text is where the contrast budget goes.** Muted values are 5.6-9.9:1, high enough to stay readable.
4. **One accent family per board.** The single-accent dark boards use one hue; the gradient boards use a 4-7 stop ramp as a signature, not for body UI.
5. **Cards are one step off the background**, with a hairline border, not a shadow (Obsidian: `#0D0F14` card on `#07080A`, border `#1D2028`).
6. **Status colors are separate** from the accent: green `#4ADE80` / `#15803D` for "live", amber for "in progress". Many light boards share `#15803D`.

## Sources

The canvas artboards (all 32 `.dc.html` files and `canvas.json`), read December 2026. See [07-sources.md](07-sources.md).
