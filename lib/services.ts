/**
 * Content of the service pages (/services/…) and of /working-with-me.
 * Same rule as lib/site.ts: no invented proof. Project facts repeat WORK and CASE_STUDIES or can be
 * seen on the client's live site, and promises repeat the FAQ, PROCESS and SUPPORT copy. The payment
 * terms and the 15 days of free fixes are Shubham's (2026-12-26). Prices are left out until Shubham sets them (docs/33-service-pages.md).
 */

import type { CONTACT, WORK } from "@/lib/site";

/** Flexible: the client picks one of these with Shubham, and it goes in the written scope. */
const PAYMENT = "30% to start, 40% midway and 30% at handover, or half to start and half at handover";

type ProjectName = (typeof WORK.projects)[number]["name"];

export type Service = {
  slug: string;
  icon: string;
  /** Short name: cards, breadcrumb, footer. */
  name: string;
  /** One line for the home page card and llms.txt. */
  card: string;
  seo: { title: string; description: string };
  headline: string;
  sub: string;
  /** Ticked for the visitor in the enquiry form. */
  projectType: (typeof CONTACT.projectTypes)[number];
  signs: { heading: string; items: readonly string[] };
  proof: {
    heading: string;
    lead: string;
    /** `tries`: things a visitor can test on the live site right now. */
    projects: readonly { name: ProjectName; where: string; tries: readonly string[] }[];
  };
  gets: { heading: string; items: readonly { title: string; body: string }[] };
  faqs: readonly { q: string; a: string }[];
};

export const serviceUrl = (s: Pick<Service, "slug">) => `/services/${s.slug}`;

const SHOPIFY: Service = {
  slug: "shopify-stores",
  icon: "layers",
  name: "Shopify stores",
  card: "For shops whose visitors look around, get stuck on a question and leave.",
  seo: {
    title: "Shopify Developer for Independent Shops and Brands",
    description:
      "Freelance Shopify developer. I build stores that help shoppers choose, check delivery and buy. See a live store I built, then get a free written estimate.",
  },
  headline: "A Shopify store that *helps people choose*.",
  sub: "Most shoppers leave with a question your store didn’t answer: which one suits me, do you deliver here, when will it arrive? I build stores that answer it before they go.",
  projectType: "Business website or store",
  signs: {
    heading: "Is this *your store*?",
    items: [
      "People visit, look at a few products and leave without buying.",
      "Customers phone or message to ask things the product page should tell them.",
      "The store looks like every other store on the same theme.",
      "It’s slow or awkward on a phone.",
      "You sell in person or on social media, and have no proper store yet.",
    ],
  },
  proof: {
    heading: "Try a store *I built*",
    lead: "This store is live and taking customers. Open it and test it the way a shopper would.",
    projects: [
      {
        name: "Mattress Fitness",
        where: "Cypress, Texas",
        tries: [
          "Take the sleep quiz, for shoppers who don’t know which mattress they need.",
          "Enter a delivery ZIP code at the top of the page.",
          "Narrow the mattresses by comfort, type, size, price or brand.",
        ],
      },
    ],
  },
  gets: {
    heading: "What *you get*",
    items: [
      { title: "A design built around your buyers", body: "We start from the questions your customers ask, and the pages answer them in that order." },
      { title: "Products that are easy to find", body: "Collections, filters and search set up the way people shop, not the way the stock list is kept." },
      { title: "The feature your shop needs", body: "A quiz, a delivery check or another custom part, built when an off-the-shelf app doesn’t do the job." },
      { title: "Fast pages on a phone", body: "Light images and few add-ons, tested on small screens." },
      { title: "The basics Google needs", body: "Clear titles, descriptions and page structure. If you’re replacing an old site, its addresses redirect to the new pages." },
      { title: "A store you own", body: "It ends up in your own Shopify account, with notes your team can follow." },
    ],
  },
  faqs: [
    {
      q: "How much does a Shopify store cost?",
      a: "It depends on how many products you have and how much is custom, so I price each store individually. After a short call you get a written estimate, free. Shopify’s own monthly plan and any paid apps are separate, and I list the ones you’d need before you decide.",
    },
    {
      q: "Can you improve the store I already have?",
      a: "Yes. I look at the current store first and tell you what’s worth fixing. Often that’s a few pages and not a rebuild. If a ready-made theme would do the job, I’ll say so.",
    },
    {
      q: "Is Shopify right for me, or do I need a custom site?",
      a: "If you sell products with a normal checkout, Shopify is usually the sensible choice. A custom build makes sense when buying involves something Shopify doesn’t handle well, such as booking a fitting time at the customer’s home. I’ve built both, so I have no reason to push one.",
    },
    {
      q: "Can you move my products from another platform?",
      a: "Yes. I review what you have first, agree with you what moves, and check the result before the new store replaces the old one.",
    },
  ],
};

const BOOKING: Service = {
  slug: "booking-and-ordering-websites",
  icon: "calendar",
  name: "Booking and ordering websites",
  card: "For restaurants, trades and local services that still take everything by phone.",
  seo: {
    title: "Online Booking and Ordering Websites for Businesses",
    description:
      "Websites where customers book a time or place an order without calling. Built for restaurants, trades and local services. See live examples and get a free estimate.",
  },
  headline: "Let customers book and order *without calling*.",
  sub: "Every call you miss while you’re busy is a customer who may try someone else. I build websites that take the booking or the order for you, at any hour.",
  projectType: "Business website or store",
  signs: {
    heading: "Does this sound like *your week*?",
    items: [
      "The phone rings while you’re serving someone or out on a job.",
      "Bookings live in a notebook, a chat and someone’s memory.",
      "Two people turn up for the same slot.",
      "Customers ask for prices and times you’ve already answered ten times today.",
      "Your website shows what you do, but nobody can book or order on it.",
    ],
  },
  proof: {
    heading: "Two businesses. *Try both.*",
    lead: "Both sites are live. Go through them as a customer would, and stop before the last step.",
    projects: [
      {
        name: "Tiro Mobile Tyres",
        where: "Melbourne, Australia",
        tries: [
          "Search for a tyre by size and compare brands at one fitted price.",
          "Enter a suburb or postcode to check the van goes there.",
          "Pick a time for the fitting at home or at work.",
        ],
      },
      {
        name: "Il Mondo",
        where: "Leipzig, Germany",
        tries: ["Browse the menu on your phone.", "Put together an order online.", "Request a table."],
      },
    ],
  },
  gets: {
    heading: "What *you get*",
    items: [
      { title: "Booking that follows your rules", body: "Opening hours, travel area, how long a job takes, how many you can handle. We write these down first." },
      { title: "Prices people can see", body: "Customers pick what they need and see what it costs before they commit." },
      { title: "One place for your team", body: "Every booking and order in one admin view, so nothing lives in a chat." },
      { title: "Confirmations sent for you", body: "The customer knows it worked, and so do you, without anyone making a call." },
      { title: "Payment where it helps", body: "Take payment online, or let people pay in person if that suits your trade better." },
      { title: "A site that works on a phone", body: "Fast pages with one clear next step: book, order or call." },
    ],
  },
  faqs: [
    {
      q: "How much does a booking or ordering website cost?",
      a: "It depends on your rules: one service at fixed times is simple, while stock, travel areas and online payment take more work. If a free booking tool would cover you, I’ll say so. After a short call you get a written estimate, free.",
    },
    {
      q: "Can you add booking to the website I already have?",
      a: "Usually, yes. I look at how the current site is built first, then tell you whether adding to it or replacing it makes more sense.",
    },
    {
      q: "What if some customers still want to call?",
      a: "They can. The phone number stays on the site. The aim is that people who prefer to do it themselves don’t have to wait for you to pick up.",
    },
    {
      q: "Will my team need training?",
      a: "I show your team the admin view before launch and leave written notes. Bugs that come up in the first 15 days after launch are fixed for free.",
    },
  ],
};

const SAAS: Service = {
  slug: "saas-development",
  icon: "rocket",
  name: "SaaS product development",
  card: "For founders with an idea, or an early product, and no technical team.",
  seo: {
    title: "Freelance SaaS Developer for Founders and MVPs",
    description:
      "I design, build and launch SaaS products for founders without a technical team: accounts, billing, admin and separate customer data. Get a free written estimate.",
  },
  headline: "From an idea to a product *you can charge for*.",
  sub: "You know what the product should do, but have nobody to build it. I plan the smallest version that can take real customers, then design, build and launch it with you.",
  projectType: "SaaS / multi-tenant platform",
  signs: {
    heading: "Is this where *you’re stuck*?",
    items: [
      "You’ve explained the idea to several developers and got several very different quotes.",
      "The feature list keeps growing, and nothing has launched.",
      "Technical decisions keep coming up, and there’s nobody to ask.",
      "You have a prototype that works for one customer and would break with ten.",
      "The developer who started it has left.",
    ],
  },
  proof: {
    heading: "Products that are *live today*",
    lead: "I led the build of both as tech lead and architect. Open them and look around.",
    projects: [
      {
        name: "Sessionora",
        where: "Booking platform",
        tries: [
          "See how one platform serves many organisations, each with its own team, services and bookings.",
          "Compare the free and paid plans: billing like this is part of most SaaS products.",
          "Notice that a customer can book without creating an account.",
        ],
      },
      {
        name: "Ecommify",
        where: "Online store platform",
        tries: ["Read how it lets merchants run their own store: catalogue, orders and payments in one place."],
      },
    ],
  },
  gets: {
    heading: "What *you get*",
    items: [
      { title: "A first version worth paying for", body: "We agree who the first customers are and what they must be able to do on day one. The rest waits." },
      { title: "Accounts, teams and roles", body: "People sign up, invite colleagues and see only what they should." },
      { title: "Each customer’s data kept apart", body: "Many organisations can share one system without ever seeing each other’s records." },
      { title: "Subscriptions and billing", body: "Plans, payments and what happens when a card fails, thought through before launch." },
      { title: "An admin panel for you", body: "See your customers and fix everyday problems without asking a developer." },
      { title: "Code another developer can read", body: "Common tools, clear structure and documentation, so you can hire a team later." },
    ],
  },
  faqs: [
    {
      q: "How much does an MVP cost, and how long does it take?",
      a: "Both depend on what the first version must do, so I don’t quote before I understand it. After a short call you get a written scope, a fixed price or range, and a timeline. The estimate is free, and you decide whether to go ahead.",
    },
    {
      q: "I’m not technical. How will I know the work is good?",
      a: "You try working builds as we go, so you judge the product and not a status report. I explain decisions in plain language, and you’re welcome to have another developer review the code.",
    },
    {
      q: "Can you take over a product someone else started?",
      a: "Yes. I read the code before proposing anything, then agree a plan with you: keep it, rewrite parts of it, or a mix.",
    },
    {
      q: "Will you sign an NDA?",
      a: "Yes, happy to.",
    },
  ],
};

export const SERVICE_PAGES = [SHOPIFY, BOOKING, SAAS] as const;
export const SERVICES_BY_SLUG = { shopify: SHOPIFY, booking: BOOKING, saas: SAAS } as const;

/** The short services section on the home page. */
export const SERVICES_HOME = {
  eyebrow: "Services",
  heading: "What I can *build for you*",
  lead: "Each page shows live work you can open and use, and what you’d get.",
  working: { title: "How a project runs", body: "From the first call to a live product, and what you have at each step.", cta: "Working with me" },
} as const;

/** How a project runs, in six short facts, on every service page. The full version is /working-with-me. */
export const HOW_SHORT = {
  eyebrow: "How it works",
  heading: "How we’ll *work together*",
  lead: "It starts with a free call and a written estimate.",
  items: [
    { icon: "file", title: "A clear price first", body: "You get the scope, a fixed price or range, and a timeline in writing before work starts." },
    { icon: "check", title: "Payments in steps", body: `${PAYMENT}.` },
    { icon: "code", title: "A build you can use", body: "You open the working product as it grows, and what you notice shapes what comes next." },
    { icon: "shield", title: "Yours to keep", body: "With the final payment, the code, repository, hosting and documentation move to you." },
    { icon: "lifebuoy", title: "15 days of free fixes", body: "While your first customers use it, I fix the bugs they find. Monthly support is there if you want it." },
    { icon: "chat", title: "Private from the start", body: "I’m happy to sign an NDA before you share the details." },
  ],
  cta: "See how a project runs, step by step",
} as const;

export const WORKING = {
  path: "/working-with-me",
  name: "Working with me",
  seo: {
    title: "How I Work: From First Call to Live Product",
    description:
      "How a project with Shubham Dhiman runs: a free call, a written plan with a price, a working build you can use, launch, and 15 days of free fixes.",
  },
  headline: "You’ll always know *where your project stands*.",
  sub: "You work directly with me, from the first call to launch. Here’s how a project runs and what you have at each step.",
  stages: {
    eyebrow: "Step by step",
    heading: "From first call to *live product*",
    items: [
      { icon: "chat", title: "We talk", tag: "Free", body: "You tell me what the business needs, and I ask questions. By the end you know what I’d build first, and why." },
      { icon: "file", title: "You get a written plan", tag: "Free", body: "The scope, a fixed price or range, and a timeline, in plain language. It’s yours to keep." },
      { icon: "code", title: "You use it while I build it", body: "I send you working builds on a private address. You click through them, tell me what you think, and that shapes the next step." },
      { icon: "rocket", title: "It goes live", body: "I launch it. With the final payment, the code, database, hosting and email move to your own accounts, with documentation your team can follow." },
      { icon: "lifebuoy", title: "I stay close", body: "For 15 days, bugs that come up are fixed for free. After that, choose monthly support or have your own team take over." },
    ],
  },
  day: {
    eyebrow: "Day to day",
    heading: "What it’s like *to work with me*",
    items: [
      { title: "One person throughout", body: "I join the first call, design the system, write the code and put it live. When you ask a question, the person who built it answers." },
      { title: "Plain language", body: "I explain the options and what each one means for your budget and timeline. Then you choose." },
      { title: "Hours that work for you", body: "We pick the channel and meeting times at the start. I’ve built for clients in the UK, Germany, Dubai, the US, Australia and India." },
      { title: "Payments that follow the work", body: `${PAYMENT}. We agree which one suits you.` },
      { title: "Tools any team can pick up", body: "Next.js, Laravel, PostgreSQL and other widely used tools, so your product is easy to hire for as you grow." },
    ],
  },
  proof: {
    eyebrow: "Past work",
    heading: "A million records, *moved intact*",
    more: "Open the work",
    moreLead: "Six products and client sites, all live.",
  },
} as const;
