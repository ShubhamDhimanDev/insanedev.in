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
  notFit: readonly string[];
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
  sub: "Most shoppers leave with a question your store didn’t answer: which one suits me, do you deliver here, can I trust you? I build stores that answer it before they go.",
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
    heading: "Don’t take my word for it. *Try it.*",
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
  notFit: [
    "You want a ready-made theme switched on with no changes. You can do that yourself for less, and I’ll tell you so.",
    "You need someone to run your ads or product photography. I build the store.",
  ],
  faqs: [
    {
      q: "How much does a Shopify store cost?",
      a: "It depends on how many products you have and how much is custom, so I price each store individually. After a short call you get a written estimate, free. Shopify’s own monthly plan and any paid apps are separate, and I list the ones you’d need before you decide.",
    },
    {
      q: "Can you improve the store I already have?",
      a: "Yes. I look at the current store first and tell you what’s worth fixing. Often that’s a few pages and not a rebuild.",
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
  notFit: [
    "You take a handful of bookings a week. A free booking tool may be enough, and I’ll say so on the call.",
    "You need a marketplace to send you new customers. A website turns visitors into bookings, but it doesn’t replace marketing.",
  ],
  faqs: [
    {
      q: "How much does a booking or ordering website cost?",
      a: "It depends on your rules: one service at fixed times is simple, while stock, travel areas and online payment take more work. After a short call you get a written estimate, free.",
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
      "You can’t tell whether what you’re being told technically is true.",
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
  notFit: [
    "You need a team of ten next month. I’m one developer, and I lead the work personally.",
    "You haven’t spoken to a single possible customer yet. Do that first. It’s cheaper than software, and I’m happy to say what to ask.",
  ],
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
  lead: "Each page shows live work you can open and test, what you get, and when I’m not the right person.",
  trust: { title: "Never hired me before?", body: "See what could go wrong with any developer, and what I do about it.", cta: "How I keep your risk low" },
} as const;

/** The risk block every service page repeats. The full version is /working-with-me. */
export const RISK_SHORT = {
  eyebrow: "Your risk",
  heading: "What you risk by *asking*? Nothing.",
  lead: "The call and the written estimate are free. After that, this is how I keep the project safe for you.",
  items: [
    { icon: "file", title: "You know the price first", body: "Written scope, a fixed price or range, and a timeline, before any work starts." },
    { icon: "check", title: "You pay in parts", body: `${PAYMENT}. We agree which one suits you.` },
    { icon: "code", title: "You see it being built", body: "Working builds you can try as we go, and you can change priorities along the way." },
    { icon: "shield", title: "You own it", body: "Once it’s paid for, the code, repository, hosting and documentation are yours." },
    { icon: "lifebuoy", title: "I’m still there after launch", body: "Bugs that come up in the first 15 days are fixed for free. Monthly support after that is optional." },
    { icon: "chat", title: "Your plans stay private", body: "I’m happy to sign an NDA before you share the details." },
  ],
  cta: "See everything that could go wrong, and my answer",
} as const;

export const WORKING = {
  path: "/working-with-me",
  name: "Working with me",
  seo: {
    title: "Is It Safe to Hire Me? How I Keep Your Risk Low",
    description:
      "Hiring a freelance developer you have never met is a risk. Here is what can go wrong, what I do about each one, and how to check it before you pay.",
  },
  headline: "Hiring someone you’ve never met is *a risk*.",
  sub: "I won’t pretend it isn’t. Here’s what can go wrong when you hire a developer, what I do about each one, and how you can check it yourself.",
  fears: {
    eyebrow: "The risks",
    heading: "What could *go wrong*",
    doLabel: "What I do",
    checkLabel: "How you can check",
    items: [
      {
        fear: "“The price will keep growing.”",
        does: "You get a written scope with a fixed price or a range before any work starts. New ideas are welcome, but we agree them before I build them.",
        check: "Read the scope before you say yes. If something isn’t in it, ask me to add it.",
      },
      {
        fear: "“I’ll pay, and see nothing for months.”",
        does: `You never pay for everything up front. It’s ${PAYMENT}. I build in small steps, and you get working builds to try as we go.`,
        check: "Open the build and use it before the next payment. If it isn’t what you meant, we change course early, while it’s cheap.",
      },
      {
        fear: "“The developer will disappear.”",
        does: "You deal with me from the first call to launch, not with a salesperson who hands you over. I reply to enquiries within one business day.",
        check: "Look me up on GitHub and LinkedIn, and see how I answer your first message.",
      },
      {
        fear: "“I’ll be stuck with you forever.”",
        does: "Once the project is paid for, I move the code, database, hosting and email to your own accounts and hand over the documentation.",
        check: "Any developer who knows these common tools can pick it up. Ask one to look at it, if you like.",
      },
      {
        fear: "“It will break after launch.”",
        does: "Bugs that come up in the first 15 days after launch are fixed for free. After that you can choose monthly support, agreed in writing.",
        check: "Use those 15 days. Try everything, and send me whatever doesn’t work.",
      },
      {
        fear: "“You’ll lose or leak our data.”",
        does: "I sign an NDA if you want one. When data has to move, I plan it, move it and check it before anything switches over.",
        check: "Read below how I moved more than a million records with none lost.",
      },
      {
        fear: "“You’re in India. How will we work together?”",
        does: "We agree the channel, the rhythm and meeting times at the start. I’ve built for clients in the UK, Germany, Dubai, the US and Australia as well as India.",
        check: "Book the free call at a time that suits you, and see how it goes.",
      },
    ],
  },
  stages: {
    eyebrow: "Step by step",
    heading: "What you have in hand *at each step*",
    lead: "You can stop after either of the first two steps and owe nothing.",
    items: [
      { icon: "chat", title: "After the call", tag: "Free", body: "An honest view of whether this is worth building, and whether I’m the right person." },
      { icon: "file", title: "After the estimate", tag: "Free", body: "A written scope, a price or range and a timeline. It’s useful even if you hire someone else." },
      { icon: "code", title: "During the build", body: "Working software you can open and try, and a say in what comes next. You’ve paid for part of it, not all of it." },
      { icon: "rocket", title: "At launch", body: "A live product, and the last payment. Once it’s paid for, the code, hosting and documentation are in your own accounts." },
      { icon: "lifebuoy", title: "After launch", body: "15 days of free bug fixes. Then monthly support, or a clean handover to your team." },
    ],
  },
  proof: {
    eyebrow: "Proof",
    heading: "The riskiest job *I’ve done*",
    more: "Open the work yourself",
    moreLead: "Six products and client sites, all live.",
  },
  wrong: {
    eyebrow: "Honestly",
    heading: "When you *shouldn’t* hire me",
    items: [
      "You need a large team right away. I’m one developer, and if a project needs more hands I say so before we start.",
      "You need someone in your office. I work remotely, on India Standard Time.",
      "The lowest price matters most. Someone will always quote less.",
      "You want a developer who agrees with everything. If something isn’t worth building, I’ll tell you.",
    ],
  },
} as const;
