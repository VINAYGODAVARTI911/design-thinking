# Far From Home

A campus welcome prototype for international students at Lovely Professional University. It includes a phrase finder, a buddy request form, a campus help guide, and a sample Home Table RSVP.

- [Public GitHub Pages demo](https://vinaygodavarti911.github.io/design-thinking/)
- [Database-backed version](https://far-from-home-campus-guide.bloomyflounder64.chatgpt.site/) (requires authorized ChatGPT sign-in)

GitHub Pages serves the static demo. The hosted Worker saves buddy preferences and sample RSVPs to each signed-in account. Match and meet-up steps are previews.

## Build the Worker

Run `node worker/build.mjs` from the repository root to produce `dist/server/index.js`. The Worker expects a Cloudflare D1 binding named `DB`. Apply `drizzle/0000_student_activity.sql` before serving database requests. The hosting layer must authenticate users, strip client-supplied identity headers, and supply the trusted `oai-authenticated-user-id` header. Keep deployment configuration and credentials in the host account.