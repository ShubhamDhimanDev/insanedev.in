/**
 * All site content lives here (docs/14-copy-draft.md is the source).
 * Strings containing "[YOUR INPUT: …]" or "[VERIFY: …]" render as visible
 * markers (components/Copy.tsx) and must be resolved before launch.
 */

export const SITE = {
  name: "Shubham Dhiman",
  brand: "insanedev",
  url: "https://insanedev.in",
  email: "shubham@insanedev.in", // chosen for freelance enquiries; support@insanedev.in stays for support
  github: "https://github.com/ShubhamDhimanDev",
  linkedin: "https://www.linkedin.com/in/shubham-dhiman-dev",
} as const;

export const NAV = [
  { href: "#services", label: "Services" },
  { href: "#problems", label: "Problems I solve" },
  { href: "#work", label: "Work" },
  { href: "#process", label: "Process" },
  { href: "#about", label: "About" },
  { href: "#faq", label: "FAQ" },
] as const;

export const HERO = {
  headlineBefore: "Software problems, ",
  headlineHighlight: "solved",
  headlineAfter: " and shipped.",
  sub: "I’m Shubham, a freelance full-stack developer. Slow product, lost bookings, hours of manual work, or an idea with no one to build it? Tell me the problem, and I’ll design, build and launch the fix.",
  primaryCta: "Get a free project estimate",
  secondaryCta: "See the six journeys",
  microcopy:
    "I reply within one business day. No commitment.",
  cue: "Scroll to follow a problem from start to launch",
} as const;

/** Count-up numbers (hero + about). All derived from facts already on the site. */
export const STATS = [
  { value: 5, suffix: "", label: "years building production software" },
  { value: 6, suffix: "", label: "countries with clients" },
  { value: 7, suffix: "", label: "live products and sites" },
] as const;

export const STACK = {
  label: "Tools I use to fix it",
  items: [
    "Next.js",
    "React",
    "TypeScript",
    "Laravel",
    "Node.js",
    "PostgreSQL",
    "Redis",
    "AWS",
    "Docker",
  ],
} as const;

/** "What's inside every build": an ingredient-label view of the stack. Each tool says what job it does. */
export const FACTS = {
  heading: "What’s inside *every build*",
  lead: "No mystery ingredients. Each tool is here for a job, and I choose by what your team can maintain, not what’s fashionable.",
  panelTitle: "Build facts",
  serving: "Per project",
  jobHeader: "What it does for you",
  rows: [
    { tool: "Next.js · React", job: "Pages that load fast, rank in search and feel instant on a phone." },
    { tool: "TypeScript", job: "Fewer bugs reach your customers, and the next developer can follow the code." },
    { tool: "Laravel · Node.js", job: "Business rules, billing and APIs in code that’s easy to read and change." },
    { tool: "PostgreSQL · MySQL", job: "Data that stays correct as customers and records grow." },
    { tool: "Redis", job: "Caching and background jobs, so busy moments don’t slow everyone down." },
    { tool: "AWS · Docker", job: "Deployments that behave the same everywhere, and move cleanly to your own accounts." },
  ],
  footnote: "If your product already runs on something else, I work with that.",
} as const;

export const SERVICES = {
  heading: "What I can build for you",
  lead: "Four things I do well. If your project sits between them, that’s normal; tell me about it.",
  cta: "Tell me about your project",
  items: [
    {
      tag: "Lead service",
      service: "SaaS product development",
      title: "A SaaS product that holds up when customers arrive",
      body: "Multi-tenant architecture, accounts and roles, subscriptions and billing, admin panels, and a codebase your next developer can read. I’ve built booking platforms where many organisations share one system and each sees only their own data.",
      outcome:
        "You launch a product you can charge for, on a foundation you won’t need to rewrite.",
    },
    {
      tag: "Business sites",
      service: "Business website development",
      title: "Websites that bring in enquiries",
      body: "Fast, accessible, SEO-ready sites and booking or order flows for restaurants, services and local businesses. Built to load quickly, rank, and turn visitors into messages and bookings. Shopify and custom builds.",
      outcome:
        "A site that works on a phone, loads fast, and makes it easy to contact you.",
    },
    {
      tag: "AI",
      service: "AI integration",
      title: "AI where it actually helps",
      body: "Resume parsing and candidate scoring, support chatbots grounded in your own documentation, document search, and automations inside your existing product. I scope what’s worth automating, and what isn’t.",
      outcome:
        "Fewer repetitive tasks for your team, with a clear way to measure it.",
    },
    {
      tag: "Rescue and support",
      service: "Software rescue, maintenance and support",
      title: "Rescue and maintain what you already have",
      body: "Legacy rewrites, slow queries and pages, reliability fixes, CI/CD and monitoring. I’ve migrated a 1 million row MySQL database from v1 to v2 and cut the response time of the candidate listing APIs. Also monthly support so someone you know is looking after the product.",
      outcome:
        "A product that’s faster, safer to change, and less stressful to run.",
    },
  ],
} as const;

export type ProblemId = "mvp" | "bookings" | "slow" | "manual" | "convert" | "rescue";

/**
 * "Problems I solve": the lead section. Each problem is written from the
 * client's side (what you are seeing), then what I do, then what changes.
 * No invented results: proof lines only repeat facts from the Work section
 * and the decision log (docs/14).
 */
export const PROBLEMS = {
  heading: "Six problems. Six *journeys*.",
  lead: "Find the one that sounds like your week. Each follows the same road: where you are now, what I look at first, what I build, how it launches, and where you end up.",
  stageLabels: ["You’re here", "First, I look", "Then, I build", "Launch", "You end up here"],
  journeyOf: "Journey",
  proofLabel: "Seen in",
  cta: "Tell me about this problem",
  items: [
    {
      id: "mvp",
      first: "We agree who your first customers are and what they must be able to do on day one. Everything else waits.",
      ship: "I deploy it, move everything to your own accounts and hand over the code and docs, so you own the product.",
      tags: ["Multi-tenant", "Subscriptions & billing", "Admin panel"],
      icon: "rocket",
      tab: "I have an idea, but no technical team",
      projectType: "SaaS / multi-tenant platform",
      seeing:
        "You know what the product should do, but nobody to build it. Quotes are vague, months slip by, and the idea stays an idea.",
      doing:
        "I scope the smallest version that can take real customers, then build it: accounts and roles, subscriptions and billing, an admin panel, on a multi-tenant foundation where every customer sees only their own data.",
      changes:
        "You launch a product you can charge for, on a codebase you won’t need to rewrite.",
      proof: ["Sessionora", "Ecommify"],
    },
    {
      id: "bookings",
      first: "I map how bookings and orders really happen today: who takes them, where they get lost, and which rules apply.",
      ship: "It goes live on your own site or domain, with the admin view set up for your team.",
      tags: ["Online ordering", "Table reservations", "Online booking"],
      icon: "calendar",
      tab: "Customers can’t book or order online",
      projectType: "Business website or store",
      seeing:
        "People phone, message, or just leave. Bookings get written down twice, missed, or forgotten, and your team spends the day on the phone.",
      doing:
        "I build booking and ordering flows around how your business actually runs: availability, payments, confirmations, and one admin view for your team.",
      changes:
        "Customers can book or order at any hour, and your team sees everything in one place.",
      proof: ["Il Mondo", "Tiro Mobile Tyres"],
    },
    {
      id: "slow",
      first: "I measure before I touch anything, to find where the time actually goes: queries, pages, background jobs, servers.",
      ship: "Changes go out in small, safe steps, and I measure again so you can see the difference.",
      tags: ["Query tuning", "Data migration", "Caching"],
      icon: "gauge",
      tab: "My product is slow, and getting slower",
      projectType: "Rewrite or performance",
      seeing:
        "Pages and reports take ages, queries time out, and every new customer makes it worse. Nobody is sure why.",
      doing:
        "I measure first, then fix the real bottleneck: queries, indexes, caching, data migrations, infrastructure. I’ve migrated a 1 million row MySQL database from v1 to v2 and cut the response time of the candidate listing APIs.",
      changes:
        "A product that stays fast as the data grows, and that’s safer to change.",
      proof: ["1M-row MySQL migration", "Candidate search rewrite"],
    },
    {
      id: "manual",
      first: "I list the repetitive tasks and tell you which are worth automating, and which aren’t.",
      ship: "The automation runs inside your product, with a way to check its output and measure what it saves.",
      tags: ["Resume scoring", "Support chatbots", "Automations"],
      icon: "bot",
      tab: "My team loses hours to repetitive work",
      projectType: "AI feature",
      seeing:
        "Screening resumes by hand, answering the same support questions, copying data from one tool into another.",
      doing:
        "I add AI where it pays off: resume parsing and candidate scoring, support chatbots grounded in your own documentation, document search, and automations inside your product. I’ll also tell you what isn’t worth automating.",
      changes:
        "Fewer repetitive tasks for your team, with a clear way to measure it.",
      proof: ["Resume parser and scorer", "Support chatbots"],
    },
    {
      id: "convert",
      first: "I look at how visitors find you and where they drop off: speed, the phone layout, search visibility, and what each page asks them to do.",
      ship: "The site goes live with fast pages and one clear contact, booking or order step on every page.",
      tags: ["Fast pages", "SEO-ready", "One clear next step"],
      icon: "search",
      tab: "My website doesn’t bring in enquiries",
      projectType: "Business website or store",
      seeing:
        "Visitors arrive, but few get in touch. The site loads slowly, is hard to use on a phone, or doesn’t show up in search.",
      doing:
        "I build fast, accessible, SEO-ready sites with one clear next step on every page: a contact form, a booking, or an order. Shopify and custom builds.",
      changes:
        "A site that works on a phone, loads fast, and makes it easy to contact you.",
      proof: ["Smart Move Education Group", "Mattress Fitness"],
    },
    {
      id: "rescue",
      first: "I read the code before proposing anything, then agree a plan with you: stabilise it, rewrite parts of it, or a mix.",
      ship: "Reliability fixes, CI/CD and monitoring go in. I can stay on with a monthly support plan if you want one.",
      tags: ["Code review first", "CI/CD", "Monitoring"],
      icon: "lifebuoy",
      tab: "My codebase is hard to change",
      projectType: "Rewrite or performance",
      seeing:
        "Every change breaks something, nobody wants to touch the old code, and releases are stressful. Maybe the person who wrote it has left.",
      doing:
        "I review the code first and agree a plan with you, then stabilise or rewrite: reliability fixes, CI/CD, monitoring. I can stay on with a monthly support plan, so someone you know is looking after it.",
      changes:
        "A product that’s safer to change and less stressful to run.",
      proof: ["Joins existing codebases and teams", "CI/CD for a multi-site portfolio"],
    },
  ],
} as const;

/** "What fixed looks like": the before/after slider. Illustrative example, labelled as such. */
export const COMPARE = {
  heading: "What “fixed” *looks like*",
  lead: "An illustrative example: a service business taking bookings. Drag the handle to see the difference.",
  hint: "Drag the handle, or use the arrow keys",
  sliderLabel: "Compare before and after",
  before: {
    label: "Before",
    items: ["Bookings arrive by phone and chat", "Double bookings and missed calls", "Details live in a spreadsheet"],
  },
  after: {
    label: "After",
    items: ["Customers book online, any hour", "Slots update automatically", "Your team sees one dashboard"],
  },
} as const;

export type Project = {
  name: string;
  type: string;
  summary: string;
  tags: readonly string[];
  url?: string;
  image?: string;
  imageAlt?: string;
  status: "live" | "development" | "open-source";
  role: string;
  solves?: string;
  /** Keeps this entry out of the text Google shows under the home page. */
  noSnippet?: boolean;
};

export const WORK = {
  heading: "Problems *already solved*",
  eyebrow: "Selected work",
  lead: "Real products and sites, live today. I led the build of each one as tech lead and architect. Here’s the problem each one solves.",
  solvesLabel: "Problem it solves",
  ctaText: "Want something like this?",
  ctaLabel: "Start a project",
  projects: [
    {
      name: "Sessionora",
      solves: "Takes the back-and-forth out of scheduling and paying for sessions.",
      type: "Booking platform · SaaS",
      summary:
        "An all-in-one booking platform for organisations, teams and professionals: they publish slots, take bookings and meet over Google Meet.",
      tags: ["Slot management", "Google Meet links", "Razorpay subscriptions", "White-label"],
      url: "https://sessionora.com",
      image: "/work/sessionora.jpg",
      imageAlt: "Screenshot of the Sessionora website",
      status: "live",
      role: "Tech lead and architect",
    },
    {
      name: "Ecommify",
      solves: "Lets a merchant launch an online store without building one from scratch.",
      type: "Online store platform · SaaS",
      summary:
        "The live landing page for Ecommify, a Shopify-style platform that lets merchants launch and run their own online store: catalogue, orders and payments in one place.",
      tags: ["Multi-store", "Catalogue & orders", "Online payments", "Merchant dashboard"],
      url: "https://ecommify.store",
      image: "/work/ecommify.jpg",
      imageAlt: "Screenshot of the Ecommify website",
      status: "live",
      role: "Tech lead and architect",
    },
    {
      name: "Il Mondo",
      solves: "Lets guests order food and reserve a table without picking up the phone.",
      type: "Restaurant website · Online ordering",
      summary:
        "The website for Il Mondo, an Italian and Indian restaurant in Leipzig: guests browse the menu, order online and request a table.",
      tags: ["Online menu", "Online ordering", "Table reservations", "Customer sign-in"],
      url: "https://il-mondo-leipzig.de",
      image: "/work/il-mondo.jpg",
      imageAlt: "Screenshot of the Il Mondo restaurant website",
      status: "live",
      role: "Tech lead and architect",
    },
    {
      name: "Tiro Mobile Tyres",
      solves: "Lets customers see a fitted price and book a mobile fitting online.",
      type: "Online tyre store · Booking",
      summary:
        "An online tyre shop for a Melbourne mobile fitting service: customers search by size or vehicle, compare brands at a fitted price and book a time at their home or work.",
      tags: ["Search by tyre size", "Fitted pricing", "Online booking", "Stock by location"],
      url: "https://www.tiromobiletyres.com",
      image: "/work/tiro.jpg",
      imageAlt: "Screenshot of the Tiro Mobile Tyres website",
      status: "live",
      role: "Tech lead and architect",
    },
    {
      name: "Smart Move Education Group",
      solves: "Turns curious students into application enquiries.",
      type: "Education consultancy website",
      summary:
        "The website for a consultancy that helps students get into UK universities: visitors explore courses, read the blog and events, and start an application.",
      tags: ["Course listings", "Application enquiries", "Blog & events", "Partner enquiries"],
      url: "https://smartmove-eg.com",
      image: "/work/smartmove.jpg",
      imageAlt: "Screenshot of the Smart Move Education Group website",
      status: "live",
      role: "Tech lead and architect",
    },
    {
      name: "Mattress Fitness",
      solves: "Helps shoppers choose a mattress and check delivery without calling the store.",
      type: "Online store · Shopify",
      summary:
        "A Shopify store for a mattress retailer in Cypress, Texas: shoppers browse leading brands, take a sleep quiz and check delivery for their ZIP code.",
      tags: ["Shopify store", "Sleep quiz", "Brand collections", "Delivery by ZIP"],
      url: "https://mattressfitness.com",
      image: "/work/mattress-fitness.jpg",
      imageAlt: "Screenshot of the Mattress Fitness online store",
      status: "live",
      role: "Tech lead and architect",
    },
    {
      name: "URL Shortener",
      type: "Tool",
      summary: "A URL shortener I built and run myself, live at url.insanedev.in.",
      tags: [],
      url: "https://url.insanedev.in",
      noSnippet: true,
      status: "live",
      role: "Tech lead and architect",
    },
  ] satisfies Project[],
} as const;

export type CaseStudy = {
  id: string;
  /** Label of the matching "Seen in" chip in PROBLEMS, so the chip can link down to this card. */
  chip: string;
  fits: string;
  client: string;
  role: string;
  title: string;
  problem: string;
  did: string;
  stats: readonly { value: string; label: string }[];
  tags: readonly string[];
};

/**
 * Engineering case studies, carried over from the original insanedev.in.
 * Only facts the owner has already published there are used (counts, line counts,
 * "zero data loss"). Performance and business metrics that could not be
 * verified were deliberately left out (docs/19: no invented proof).
 */
export const CASE_STUDIES = {
  eyebrow: "Case studies",
  heading: "The hard jobs, *in detail*",
  lead: "The harder work behind the summaries above: what was wrong, what I did, and what changed.",
  problemLabel: "The problem",
  didLabel: "What I did",
  fitsLabel: "Fits",
  roleLabel: "My role",
  ctaText: "Have a problem like one of these?",
  ctaLabel: "Tell me about it",
  items: [
    {
      id: "ceu-locker",
      chip: "1M-row MySQL migration",
      fits: "My product is slow, and getting slower",
      client: "CEU Locker",
      role: "Senior software engineer",
      title: "1M+ records moved off a ColdFusion system, with zero data loss",
      problem:
        "A continuing-education platform ran on an ageing ColdFusion system. Its production database held over a million records across about 85 interrelated tables, and every professional’s license history had to survive the move.",
      did: "I migrated the data onto the rebuilt Laravel and MySQL version 2, so that no record was lost and no license history was broken.",
      stats: [
        { value: "1M+", label: "Records migrated" },
        { value: "~85", label: "Tables migrated" },
        { value: "0%", label: "Data loss" },
        { value: "0", label: "Post-migration integrity issues" },
      ],
      tags: ["Laravel", "PHP", "MySQL", "ColdFusion (source)"],
    },
    {
      id: "backpackerlist",
      chip: "Candidate search rewrite",
      fits: "My codebase is hard to change",
      client: "Backpackerlist",
      role: "Senior software engineer",
      title: "A 2,000-line search API, rewritten in about 100",
      problem:
        "A job portal’s candidate-listing API had grown into more than 2,000 lines of nested if/else filter logic. It powered both a list view and a live map view.",
      did: "I replaced it with a query builder of about 100 lines, fixed an N+1 query problem and added real pagination. The list and the map now run on one query.",
      stats: [
        { value: "2,000+ → ~100", label: "Lines of filter logic" },
        { value: "N+1 → fixed", label: "Queries per request" },
        { value: "Added", label: "Pagination" },
        { value: "2 → 1", label: "Views on one query" },
      ],
      tags: ["Laravel", "PHP", "Eloquent ORM", "MySQL", "JavaScript"],
    },
    {
      id: "cicd",
      chip: "CI/CD for a multi-site portfolio",
      fits: "My codebase is hard to change",
      client: "A group of websites",
      role: "Senior software engineer",
      title: "Releases that no longer depend on someone doing them by hand",
      problem:
        "Several developers needed to work on a group of websites in parallel, testers needed a safe place to check every change, and production deploys were done by hand.",
      did: "I introduced GitHub Actions and Docker across the sites: three environments per site, a dev environment per branch for testers, and verified changes reaching production automatically.",
      stats: [
        { value: "0", label: "Manual deploy steps" },
        { value: "3", label: "Environments per site" },
        { value: "Per branch", label: "Dev environments" },
        { value: "Automated", label: "Path to production" },
      ],
      tags: ["Docker", "GitHub Actions", "Laravel", "Nginx", "AWS"],
    },
    {
      id: "sessionora",
      chip: "Sessionora",
      fits: "I have an idea, but no technical team",
      client: "Sessionora",
      role: "Tech lead and architect",
      title: "Many organisations on one booking platform, each seeing only its own data",
      problem:
        "A booking platform has to let many organisations share one system without ever seeing each other’s data, and without two people ending up in the same slot when bookings arrive at the same moment.",
      did: "I designed the multi-tenant foundation so every organisation’s data is separated on a shared database, and slot booking is built to stay correct under concurrent requests. Real-time updates keep each dashboard current.",
      stats: [],
      tags: ["Laravel", "Next.js", "PostgreSQL", "Redis", "WebSockets"],
    },
  ] satisfies CaseStudy[],
} as const;

export const TESTIMONIAL = {
  // Paraphrased from the restaurant's verbal feedback, not a verbatim quote. Approved by Shubham 2026-12-18.
  quote: "Our customers loved the new look of the website, and it’s easy to follow the steps to order food.",
  name: "Il Mondo",
  role: "restaurant in Leipzig",
} as const;

export const PROCESS = {
  heading: "From “I have a problem” to *live*",
  lead: "Four steps, no surprises. You always know what’s happening and what it costs.",
  steps: [
    {
      icon: "chat",
      visual: "discovery",
      title: "Discovery call",
      body: "A short call to understand the goal, users and constraints.",
    },
    {
      icon: "file",
      visual: "scope",
      title: "Scope and estimate",
      body: "You get a written scope, a fixed price or range, and a timeline. You decide whether to go ahead.",
    },
    {
      icon: "code",
      visual: "build",
      title: "Build in small steps",
      body: "You see working software as we go, and you can change priorities along the way.",
    },
    {
      icon: "rocket",
      visual: "launch",
      title: "Launch and support",
      body: "I deploy it, move everything to your own accounts, hand over the code and docs, and stay available for fixes after launch. Ongoing support is available.",
    },
  ],
} as const;

export const SUPPORT = {
  eyebrow: "Support and maintenance",
  heading: "Launch is the start. *I stay on* after it.",
  lead: "Software needs looking after once real people use it. This is how I keep what I build running, and the three ways you can go on from launch.",
  cycleLabel: "The maintenance loop",
  cycle: [
    {
      icon: "gauge",
      title: "Watch",
      body: "Errors, uptime and speed are checked, so problems surface before your customers report them.",
    },
    {
      icon: "code",
      title: "Fix",
      body: "A bug is reproduced, fixed and deployed, with a short note on what went wrong.",
    },
    {
      icon: "shield",
      title: "Update",
      body: "Dependencies, framework versions and security patches are kept current.",
    },
    {
      icon: "rocket",
      title: "Improve",
      body: "Small changes and new features, scoped and agreed with you before I start.",
    },
  ],
  plansLabel: "Pick how you want to continue",
  coversLabel: "What this covers",
  plans: [
    {
      id: "fixes",
      icon: "lifebuoy",
      name: "Launch fixes",
      line: "Bugs fixed after go-live",
      covers: [
        "Bugs that show up in the first 15 days are fixed for free",
        "The same developer who built it, so no ramp-up",
        "A clean stop when things are stable",
      ],
      fit: "For a finished product with a small, steady scope.",
    },
    {
      id: "monthly",
      icon: "shield",
      name: "Monthly support",
      line: "Ongoing care, month to month",
      covers: [
        "Bug fixes whenever they come up",
        "Dependency and security updates",
        "Error and uptime monitoring",
        "Small changes and improvements each month",
        "Scope, hours and price agreed in writing",
      ],
      fit: "For a product that is live and earning, and has to stay that way.",
    },
    {
      id: "handover",
      icon: "file",
      name: "Hand-over",
      line: "Your team takes it from here",
      covers: [
        "Full source code and repository access",
        "Hosting, database and email moved to your accounts",
        "Documentation your team can follow",
        "No lock-in to me",
      ],
      fit: "For a team that has its own developers.",
    },
  ],
  note: "Hours, response times and the monthly price are agreed in writing before launch, not on this page.",
  cta: "Ask about this",
} as const;

export const FAQ = {
  heading: "Questions I *get asked*",
  items: [
    {
      q: "How much does a project cost?",
      a: "It depends on the scope, so I price each project individually. After a short call I’ll send a written estimate. A rough budget range helps me tell you what’s realistic.",
    },
    {
      q: "Who owns the code?",
      a: "You do. When the project is paid for, you receive the full source code, access to the repository and hosting, and the documentation.",
    },
    {
      q: "Who will I be working with?",
      a: "Me, as your tech lead and architect, from first call to launch. If a project needs more hands, such as design or QA, I’ll tell you up front and we agree it before anyone else joins.",
    },
    {
      q: "Where is it hosted while you build it?",
      a: "On my own hosting, database and email, under a development domain, so you can follow progress and try working builds. When the project is done I move everything (code, database, hosting setup and email) over to your own accounts.",
    },
    {
      q: "Can you work with my existing product or team?",
      a: "Yes. I regularly join existing codebases and teams, review the code first, and agree on how we work.",
    },
    {
      q: "What happens after launch?",
      a: "Bugs that come up in the first 15 days after launch are fixed for free. After that you can keep me on a monthly support plan, or hand it to your team with the documentation.",
    },
    {
      q: "How do we communicate?",
      a: "You’ll get regular updates and working builds, not silence followed by a big reveal. I work on India Standard Time (I’m in Dehradun), and we agree the channel and rhythm at the start.",
    },
    {
      q: "Do you sign an NDA?",
      a: "Yes, happy to.",
    },
    {
      q: "Which technologies do you use?",
      a: "Mostly Next.js, React, TypeScript, Laravel, Node.js, PostgreSQL, Redis and AWS. I pick what suits your product and your team’s ability to maintain it, not what’s fashionable.",
    },
    {
      q: "Do you work with clients outside India?",
      a: "Yes. I’ve built for clients in six countries so far: India, the UK, Germany, Dubai, the US and Australia.",
    },
  ],
} as const;

export const ABOUT = {
  heading: "About *me*",
  statement:
    "I’m Shubham, a full-stack developer in Dehradun, India. For the last 5 years I’ve built web products for clients in six countries, and I like the parts of software that decide whether a product survives: clean data models, multi-tenant boundaries, fast pages, and code that someone else can pick up.",
  paragraphs: [
    "I led the build of Sessionora, Ecommify and several business sites as tech lead and architect. I take on projects directly, for people who want one accountable lead from first call to launch. I explain trade-offs in plain language and I’ll tell you when something isn’t worth building.",
    "A PC arrived at home in 2004 and I’ve barely looked away since. I taught myself to code during a mechanical engineering degree, and I still enjoy the original feeling: tell a machine exactly what to do, and watch it do it. Software that is technically correct but that nobody needed is still a failure, so I’ll ask about the problem until I can push back when a simpler answer fits better.",
  ],
  tile: { big: "5 years", small: "Full-stack, in production." },
  countries: ["India", "UK", "Germany", "Dubai", "US", "Australia"],
} as const;

export const CONTACT = {
  heading: "Tell me about *your project*",
  lead: "Two minutes now saves us both a week later. I read every message myself and reply within one business day.",
  projectTypes: [
    "SaaS / multi-tenant platform",
    "Business website or store",
    "AI feature",
    "Rewrite or performance",
    "Support / retainer",
    "Not sure",
  ],
  timelines: ["ASAP", "Within a month", "1 to 3 months", "Flexible"],
  privacy: "I only use your details to reply to you.",
  success: "Thanks, I’ve got it. I’ll reply to {email} within one business day.",
  errorGeneric: "That didn’t send. Please try again, or email me directly.",
  errorRateLimit: "Too many attempts. Please wait a few minutes, or email me directly.",
} as const;

export const FOOTER = {
  ctaHeading: "Have a product to build? Let’s *talk*.",
  year: 2026, // constant on purpose: new Date() during render breaks prerendering with Cache Components
} as const;
