# 12. Recommendations for insanedev.in

These are **proposals** that connect the research in files 01-11. They are my reasoning, not findings, and the choices are yours. Nothing here has been built.

> **Update 2026-12-17:** you chose **Graphite & Lime** (board 9, Bricolage Grotesque) as the main theme, with a light version, a toggle and device detection. See [13-graphite-lime-theme.md](13-graphite-lime-theme.md). Sections 2 and 3 below are kept as the original options and are **superseded** (the Obsidian default no longer applies). You also decided: audience is a mix of founders, technical teams and local businesses; niche is SaaS / multi-tenant platforms; Pryon and insanedev.in cross-link both ways; experience is 5 years and you built all Pryon-listed projects. Decisions 1, 2 and 6 in section 6 are therefore settled.

## 1. What already exists

The canvas ([08](08-canvas-palettes.md), [09](09-canvas-fonts.md)) is a set of 32 looks for one draft site. The draft is already written for lead generation. From the Obsidian board:

| Element | Draft content | Matches the playbook ([02](02-lead-generation-playbook.md))? |
|---|---|---|
| Availability | "Open for freelance projects" with a status dot | Yes (availability signal) |
| Hero | "Software that scales as fast as your business." + "I'm Shubham, a full-stack developer building scalable SaaS products, AI-powered applications and modern web experiences for founders and teams." | Audience is named (founders and teams); the headline is more tagline than outcome |
| CTA | Primary "Get a free project estimate" + secondary "See selected work" | Yes (specific wording, one primary) |
| Proof strip | 4.5+ years, multi-tenant SaaS architecture, under 50ms P95 lookup | Yes, but see "Facts to verify" |
| Stack | Next.js, React, TypeScript, Laravel, Node.js, PostgreSQL, Redis, AWS, Docker | Fine as a support strip |
| Services | SaaS & multi-tenant platforms, AI integrations, legacy rewrites, real-time systems & CI/CD | Specific and outcome-oriented |
| Work | Sessionora, Smart Move, AI Support Chatbot, with live/in-progress status | Yes |
| Case studies | CEU Locker (1M rows, 0% data loss), Backpackerlist (<50ms P95), RAG chatbot (~40% deflected) | Yes (result-first rows) |
| Process | Discovery call, scope & estimate, build in weeks, launch & support | Yes (4 steps) |
| Contact | Project-type chips, email, details, "Send enquiry", mailto fallback | Yes (qualifying) |

Gaps against the playbook: no testimonials, no FAQ, no pricing (a `[YOUR PRICING MODEL]` placeholder), no About section, and the case studies are one-line rows with no detail pages.

### Facts to verify before publishing

The draft contains claims I cannot check: "4.5+ years", "under 50ms P95", "0% data loss", "~40% deflected", and client names (CEU Locker, Backpackerlist). Use only numbers you can back up, and get permission for client names. Your own Pryon plan applies the same rule ("no invented client numbers, logos or testimonials").

### Inconsistencies to reconcile

- **Smart Move** is described differently: the canvas says "a mini CMS built for a college so staff can publish without a developer"; the Pryon site says "a consultancy that helps students get into UK universities". Pick the accurate description.
- **Sessionora and Smart Move appear on both sites.** Decide how the freelance site and the company site relate, and keep the wording and credit consistent (who built what, and whether it was as a freelancer or as Pryon).

## 2. Palette shortlist (superseded by file 13)

Choose by who is hiring. All of these have main text at AAA and muted text at AA or better ([08](08-canvas-palettes.md)).

| Pick | Mode | Why | Button contrast | Watch |
|---|---|---|---|---|
| **1 Obsidian** (Geist + Geist Mono, violet `#8B7BFF`) | Dark | The entry board and the one with full interaction. Dark, near-black, single accent matches the research's "premium developer" signals. Strongest "engineering" signal | `#0A0A12` on `#8B7BFF` 6.0:1. White on it only 3.3:1, so keep dark text | Violet as small text is 6.1:1, fine |
| **4 Terminal Teal** (Space Grotesk + JetBrains Mono, `#00ADB5`) | Dark | Based on a known four-color set; techy but approachable | `#222831` on `#00ADB5` 5.4:1. White on teal only 2.7:1 | Do not put white text on the teal |
| **8 Midnight Blue** (Sora, `#8FD0FF`) | Dark | Calm and corporate, high contrast (11:1) | `#0A1428` on `#8FD0FF` 11.0:1 | Shares Sora with Pryon, so the two sites would look related |
| **11 Arctic** (IBM Plex Sans + Mono, teal `#0B7285`) | Light | Clean, technical, light. Good if clients are non-technical business owners | White on `#0B7285` 5.6:1 | Teal as small text 5.2:1, fine |
| **23 Cobalt Sky** (Urbanist, `#2563EB`) | Light | Familiar "trust" blue, close in spirit to Pryon | White on `#2563EB` 5.2:1, on `#1E3A8A` 10.4:1 | |
| **7 Sage** (Plus Jakarta Sans, `#2F5D50`) | Light | Calm and distinctive among blue-heavy developer sites | White on `#2F5D50` 7.5:1 | Muted text 5.6:1, near the limit |
| **9 Graphite & Lime** (Bricolage Grotesque, `#C6F432`) | Dark | Most memorable and high-energy | `#111214` on `#C6F432` 14.6:1 | Loud; may feel less "enterprise" |

Reasoning, not evidence:
- Sources say dark, high-contrast themes with restrained motion read as premium for developers ([03](03-premium-design-guide.md)), but no source shows a dark site converts better than a light one.
- If the target is startup founders and technical teams, a dark board such as Obsidian fits. If it is local business owners, a light board (Arctic, Cobalt Sky, Sage) is the safer, more familiar look.
- Avoid the weak-accent boards for text: Glacier, Prism, Raspberry and Blush Rose Gold need their deep ramp end for small text.
- The gradient boards (13-22) are the most "designed" but conflict with the research's call for restraint; the Pryon brand guide makes the same point ("do not turn every component into a gradient").

**Suggested default if you want one answer:** Obsidian, since the copy is already written for it and it reads as an engineering practice. Keep the violet for buttons and links, and use the other roles from [08](08-canvas-palettes.md): background `#07080A`, card `#0D0F14`, border `#1D2028`, text `#EDEEF0`, muted `#A4A8B3`.

## 3. Type recommendation (superseded by file 13)

- **Primary option:** Geist (display + body) + Geist Mono (labels), as in Obsidian. Two families, matching the "sans + mono" developer signal.
- **Light-theme option:** a single geometric sans (Urbanist, Figtree or Instrument Sans) with no mono. Cheapest to load.
- Load with `next/font/google`, as Pryon does with Sora. Keep weights to what you use (Obsidian uses 300-700 for Geist and 400-500 for Geist Mono).
- Use the Obsidian scale as a starting point: hero `clamp(42px, 7.2vw, 92px)` at 600 with -0.045em tracking, section headline `clamp(32px, 4.4vw, 52px)`, 12px uppercase mono labels at 0.12em.
- Before wiring fonts or anything else, read the matching guide in `node_modules/next/dist/docs/`, per [AGENTS.md](../AGENTS.md).

## 4. Page structure

Combine the research playbook, the canvas draft and what Pryon does well.

1. Nav: logo, 4 links, one CTA "Start a project".
2. Hero: outcome headline, one-line who-for, primary CTA "Get a free project estimate", secondary "See selected work", availability note, 3 proof stats you can verify.
3. Stack strip.
4. Services (4), each tied to an outcome.
5. Selected work (3-5), with the real screenshots, a status tag and a link. Pryon's list is a good model: real URLs, factual summaries.
6. Case studies: result-first rows that open to a detail page using the template in [04](04-content-checklist.md).
7. Testimonial next to the claim it supports, once you have a real one.
8. Process (4 steps).
9. Pricing or packages ("starting from"), filling in the `[YOUR PRICING MODEL]` placeholder.
10. FAQ (pricing, timeline, ownership, communication, support).
11. About, written as a person.
12. Contact: project-type chips, budget range, timeline, qualifying fields, plus a booking link and email.
13. Footer: repeat the CTA, social links.

## 5. What to reuse from Pryon

| Reuse | From | Adapt |
|---|---|---|
| Typed site data feeding UI, JSON-LD and `llms.txt` | `lib/site.ts`, `app/page.tsx`, `app/llms.txt/route.ts` | Use `Person` + `ProfessionalService` structured data rather than `Organization` |
| Enquiry API: zod validation, honeypot, same-origin check, rate limit, save-before-email | `app/api/enquiry/route.ts`, `lib/server/*` | A freelancer may not need MySQL and an admin; a simpler store (a DB table, or email-only with a fallback) may do. Keep the "save first, email after" idea |
| Form UX: service chips, optional detail section, `aria-live` status | `components/EnquiryForm.tsx` | Match the chips to your four services; add timeline |
| Gated asset as a lead magnet | `components/DeckDialog.tsx` | Could be a short "how I scope a project" PDF |
| Native `<dialog>` for any modal | `EnquiryPopup.tsx` | Prefer **no timed popup** (see below) |
| Reveal and clip-path helpers, reduced-motion handling | `components/motion.tsx`, `app/globals.css` | Keep one effect per section, played once |
| Design-doc discipline: audit, direction, build order, "done means", honesty rules | `docs/REDESIGN-PLAN.md`, `HOMEPAGE-PLAN.md` | Write a short equivalent for this site |
| Performance targets | `REDESIGN-PLAN.md` §7 | LCP under 2.5s, INP under 200ms, CLS under 0.1 |

### What to do differently from Pryon

- **First person.** A freelancer site sells one person; "I" and your photo build more trust than "we". Pryon's gaps (AI-generated team photo, no named quote) matter more here.
- **Skip the timed popup on every load.** The research lists pop-ups as a dated pattern, and Pryon's own plan avoids other attention-grabbing effects. If you want a popup, trigger it by intent (after scroll depth or on exit) and test it.
- **Add one real testimonial and one real number per case study** once you can verify them. Pryon has none, in line with its honesty rule; for a solo developer, a single named quote does a lot.
- **Lighter structure.** Pryon's homepage has about 13 content sections plus 7 CTA bands and pinned scroll stages, which suits a company with a sales funnel. A solo site likely works better with fewer, clearer sections (the research favors clarity, though no source measures it).
- **Keep the CTA discipline.** Pryon's repeated CTA bands with the "reply within one business day" promise are a good pattern; use fewer, placed after services and case studies.

## 6. Decisions only you can make

1. Audience: founders and technical teams, or local business owners. This chooses dark or light.
2. Palette and fonts from the shortlist above (or your own mix).
3. Which projects to feature, and the accurate description of each (see "Inconsistencies").
4. Which numbers and client names you can publish.
5. Pricing model and the contact method (form, booking tool, email).
6. How insanedev.in and Pryon relate, and whether they cross-link.
7. Whether to include a blog, given the AEO value Pryon has built around it.

## 7. Suggested next steps

1. Decide the audience and pick the palette and fonts.
2. Supply the real content: case studies with verifiable results, testimonials, pricing, the About text.
3. I read the Next.js docs in `node_modules/next/dist/docs/` and propose the build (sections, data file, form backend).
4. Build the site, adding analytics and event tracking from the first release so you can measure CTA clicks and enquiries.
