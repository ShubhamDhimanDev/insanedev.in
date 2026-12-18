# 03. Premium Design Guide (2026)

What reads as "premium" for a developer or freelancer portfolio. Sources are design-trend articles and descriptions of example sites. The judgments are opinion, not measured. I did not visually inspect the examples.

## Principles

1. **Premium is mostly restraint.** The credible sources stress restraint and accessibility over decoration.
2. **Typography is the strongest signal.**
3. **Motion should have a purpose.** It guides attention and gives feedback.
4. **Don't let design hide the offer.** A clever site that obscures what you sell fails as a lead-gen tool.

## Typography

- Use a distinctive display or variable typeface for the hero. Sources describe "typography as the hero element" with oversized headlines and editorial layouts.
- Pair it with a clean, highly legible body font.
- Keep a clear hierarchy: large headings, matched text opacity for secondary text (Ivo Mynttinen is credited for this).
- Examples: Jacek Hirsz (custom font, bright green on dark), Ed Ng (large-scale type, magazine layout), Jack Jeznach (typography-focused, monochrome).

## Color and theme

- Dark, high-contrast themes are standard now. One guide suggests deep black or very dark gray to create depth.
- Limit the palette: a neutral base plus **one accent color** (Jack Jeznach, Jacek Hirsz).
- Dark mode alone does not guarantee contrast. Check text contrast ratios.
- Prefer a theme that follows system settings, with an optional light mode. One source calls static toggles outdated.

## Layout and whitespace

- Generous whitespace and few nav items. Axelle Pasquier limits the nav to three options. Mark Clennon's navigation is minimal.
- Hick's Law (cited by HubSpot): fewer options reduce decision time.
- A sticky header that stays visible helps access to the CTA (Colorlib notes floating headers as a plus on several sites).
- Editorial or grid layouts for project work. Large project media on whitespace (Adhemas Batista, Adam Brooks).
- One-page or semi-one-page structure with deeper case study pages (Lars Olson, Brittany Chiang).

## Imagery

- High-quality project visuals: device mockups, screen recordings, or short project videos (Andrew McCarthy, Devon Stank's hero video).
- Consistent framing and aspect ratios.
- A real photo of you in the hero or About section adds trust (Adam Brooks, Ruben Kuipers).

## Motion

- Expected minimum: entrance animations, hover states, smooth scroll reveals, smooth page transitions.
- Use scroll-driven effects sparingly. Native CSS scroll timelines are emerging.
- Motion keeps a minimal design from feeling "dead" (cyber-minimalist guide).
- **Respect `prefers-reduced-motion`** and let users pause or disable motion.
- Examples: Tamal Sen (subtle scroll reveals), Ivo Mynttinen (smooth page transitions), Diego Toda de Oliveira (case studies flip in and out on scroll).

## One signature detail

Pick one memorable touch rather than many:
- Custom cursor that reacts to elements (Olaolu Olawuyi).
- Mouse-reactive background (Jacek Hirsz).
- Micro-interactions with sound (Josh W. Comeau).
- A yearly redesigned illustrated character (Lynn Fisher).
- Interactive 3D (Bruno Simon). This is a showpiece move and risky for lead generation.

## Performance and accessibility

- Fast loading, no layout shift, optimized images and video.
- Works on mobile first.
- Accessible contrast, focus states, keyboard navigation, reduced-motion support.
- A slow or broken site is read as a sign of poor work (Twine).

## Suggested direction for this project

Not a research finding. A proposal based on it:
- Dark near-black base, one accent color.
- Large display typeface in the hero, clean sans for body.
- Restrained scroll reveals and hover states, with reduced-motion support.
- Real project media in case studies.
- One signature interaction that does not block the CTA.
- Lead-gen structure from [02-lead-generation-playbook.md](02-lead-generation-playbook.md).

## What to avoid

- 3D or game-like navigation as the main way to reach work, unless your niche is 3D or WebGL.
- Slow carousels, exit pop-ups and other dated patterns (David Walsh).
- Heavy animation that delays the hero message or CTA.
- Template-looking layouts with generic stock imagery.
