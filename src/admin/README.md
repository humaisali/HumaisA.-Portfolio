# Portfolio admin audit and editing guide

Open [Admin Dashboard](https://engineerhumais.vercel.app/admin) and sign in with the account configured on Render. Open an editor, make your changes, then select **Save changes**. The editor confirms the save after MongoDB acknowledges it. **View portfolio** opens the public site so you can check the result.

| Dashboard editor | Public portfolio coverage |
| --- | --- |
| Personal & hero | Display name, animated roles, tagline, headline, hero and About bios, headshot, résumé, profile facts, availability, contact information and social links |
| Site settings | Navigation, homepage headings and captions, section visibility, featured and collection copy, footer, loader, chatbot title and greeting, calls to action and browser metadata |
| Projects & case studies | Featured cards, collection cards, category and search values, publishing, URLs, source and demo links, preview image and complete case-study content, including the gallery |
| Skills | Add or rename categories, move skills between them, and reorder both categories and skills. Save to apply the order to the public Skills section. |
| Experience | Work timeline, dates, company, role, type, description, accent color and technologies |
| Education | Schools, qualifications and dates in About |
| Certifications | Cards, issuing organizations, artwork, PDF previews and verification links |
| Statistics | Counter labels, values and suffixes. Enable **Stats** under **Site settings → Visibility** to render the counters on the homepage |
| Messages | Contact-form submissions, unread and replied filters, read status, reply links and message deletion |
| Overview | Content and inbox counts, API status and database status |

List editors support adding, removing and reordering. A project slug sets its public URL, so changing an existing slug changes the address visitors use. Images, résumé files and certificates take a public HTTP(S) URL or a path to an asset already deployed with the site. The footer and contact surfaces share the same profile links and details.

The API loads the existing Atlas collections on first startup and initializes the editor document once. The standalone contact inbox continues to use the messages collection. An editor opened before another save will ask you to reload when its revision is stale. Public pages refresh after a save within the same origin and periodically for other visitors.

## Verification

- The public homepage, project collection, project detail and admin routes were exercised in the browser. All eight editors loaded, and a homepage edit made in the browser reached the open public tab.
- All eight section saves were verified through the authenticated API, the public API and direct reads of an isolated MongoDB Atlas database. The edited content survived an API restart. The checks also covered legacy migration, draft projects, concurrent-save protection and the contact inbox lifecycle.
- The chatbot uses the published portfolio and can answer common questions from that data when Gemini is unavailable. Set `GEMINI_API_KEY` on Render to enable model-generated responses.
