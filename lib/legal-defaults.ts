/**
 * Suggested Privacy Policy and Terms of Use, written to match what this site really does.
 * They are plain Markdown and can be edited on the admin Legal pages screen (or by Claude).
 * A page with no saved text uses these. Not legal advice: have a lawyer look at them if the business grows.
 */

import { SITE } from "@/lib/site";

export const DEFAULT_UPDATED = "20 December 2026";

export const DEFAULT_PRIVACY = `This site is run by ${SITE.name}, an individual freelance software developer based in India. This page explains what personal information the site collects, why, and what you can ask me to do with it. I wrote it in plain words on purpose.

## Who is responsible

${SITE.name}, India. For anything about your data, write to [${SITE.email}](mailto:${SITE.email}). That address is also my contact for privacy complaints.

## What I collect, and why

**When you send an enquiry** (the contact form or the popup): your name, email address, the project details you type, and any optional fields such as budget or company. I also store the page you were on and, if there was one, the site or campaign link that brought you here. I use this only to reply to you and to follow up on your enquiry. The legal basis is your consent (you chose to send it) and my legitimate interest in answering people who write to me.

**When you comment on a post:** the name and comment you type, and an email address if you give one. The email is optional, is never shown on the site and is never used for marketing. Comments are checked before they appear.

**When we exchange email:** I keep the messages, since they are the record of our conversation.

**Anonymous visit statistics.** To learn which pages are useful, the site counts visits itself. No third-party analytics service is used. For each page view or click on a tracked button it records: the page, the time, the type of device (phone, tablet, computer), the browser and operating system name (for example "Chrome on Windows", never the version), the site that sent you here, the country (worked out from your IP address with a free database that runs on the server, after which the IP address is thrown away) and a random daily code that cannot be traced back to you and changes every day, so the same person cannot be followed from one day to the next. Your IP address is **not** stored with these statistics. The site asks you about this in a small notice at the bottom of the page: if you press **Decline**, or your browser sends a Do Not Track or Global Privacy Control signal, your visits are not counted. You can change your mind at any time with the "Cookie settings" link in the footer.

**Server logs.** My hosting provider keeps ordinary technical logs (IP address, time, the page requested) for security and fixing faults. I do not use them to identify visitors.

**Short-term use of your IP address.** Your IP address is held in the server's memory for a minute or so to limit abuse of the forms (for example, someone sending hundreds of messages). It is not written to the database.

## Cookies and similar storage

The site sets **no tracking or advertising cookies**. Your browser stores three small notes on your own device, only so the site works the way you left it: your light or dark theme choice, your answer to the cookie notice, and a note that you have already seen or closed the enquiry popup (so it does not keep opening). They never leave your browser. There is also a login cookie, used only by me when I sign in to run the site. Because no tracking or advertising cookies are used, declining affects only the anonymous visit counter.

## Who else sees your information

- My **hosting and database provider** (Hostinger), because the site and its data live on their servers.
- My **email provider**, which carries the messages I send and receive.
- If you click the **booking link**, you go to the scheduling service I use, and its own privacy policy applies from there.
- I may use an **AI assistant** (Claude, by Anthropic) to help me read and answer enquiries, which means the text of an enquiry can be processed by it.

I do not sell your data, I show no ads, I load no third-party tracking scripts, and the fonts are served from this site itself.

Some of these providers may store data outside India, including in the EU or the United States.

## How long I keep it

- **Enquiries, comments and emails:** kept until you ask me to delete them. I may also delete old ones that are clearly spam or irrelevant.
- **Anonymous visit statistics:** kept with no time limit, since they contain nothing that identifies a person.

## Your rights

You can ask me to show you what I hold about you, to correct it, or to delete it, and you can withdraw consent at any time. I will reply within 30 days. If you are in the European Economic Area or the UK, you also have the rights set out in the GDPR, including the right to complain to your local data-protection authority. If you are in India, you have the rights set out in the Digital Personal Data Protection Act, 2023. To use any of these rights, email [${SITE.email}](mailto:${SITE.email}).

## Children

This site is meant for businesses and adults. I do not knowingly collect information from children. If you think a child has sent me something, write to me and I will delete it.

## Security

Data is stored on a protected server, the site is served over HTTPS, and only I have access to the admin area. No system is perfectly secure, so I cannot promise absolute safety, but I take reasonable care.

## Changes to this page

If I change how the site handles personal information, I will update this page and the date at the top.

## Contact

[${SITE.email}](mailto:${SITE.email})
`;

export const DEFAULT_TERMS = `These terms apply when you use ${SITE.url.replace("https://", "")}. By using the site you agree to them. If you do not agree, please do not use the site. The site is run by ${SITE.name}, an individual freelance software developer based in India.

## Using the site

You may read the site, share its links and contact me through it. Please do not try to break it, overload it, scrape it at a harmful rate, or send spam or anything unlawful through its forms and comments.

## What is on the site

The words, design and images on the site belong to me (or are used with permission) and all rights are reserved. You may quote short parts with a link back to the source. Please do not copy whole pages or blog posts. Code snippets in blog posts are free for you to use in your own projects, with no promise that they are right for your case.

## Comments

Comments are checked before they appear. I may edit, refuse or remove any comment, for example if it is spam, abusive, off topic or advertising. You are responsible for what you write and must not post anything you do not have the right to share. By posting a comment you let me display it on the site.

## No advice, no guarantees

Blog posts and other content are general information and my own opinions. They are not professional, legal, financial or security advice. The site and its content are provided "as is", without any promise that they are complete, up to date or error free, and the site may be unavailable or change at any time.

## Enquiries are not contracts

Sending an enquiry or booking a call does not create a client relationship or any obligation on either side. Estimates I give are not binding. Paid work happens only under a separate written agreement or proposal that we both accept.

## Links to other sites

The site links to other websites, including client projects, booking and social media. I do not control them and am not responsible for their content or how they treat your data.

## Limit of liability

To the extent the law allows, I am not liable for any loss or damage that comes from using the site or relying on its content. Nothing here limits a liability that cannot be limited by law.

## Privacy

How I handle your personal information is described in the [Privacy Policy](/privacy).

## Governing law

These terms are governed by the laws of India, and the courts of India have jurisdiction over any dispute about them.

## Changes

I may update these terms from time to time. The date at the top shows the latest version, and using the site after a change means you accept it.

## Contact

[${SITE.email}](mailto:${SITE.email})
`;
