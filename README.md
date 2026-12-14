<p><a href="https://www.revorahealthcare.com">
  <img src=".github/readme/one-drop.svg" width="100%" alt="Revora Healthcare. Healthcare, beyond the cure. A drop falls from a filling nozzle into the iris of the Revora logo and ripples outward.">
</a></p>

The website of Revora Healthcare Private Limited, a pharmaceutical company in Ahmedabad that makes eye-care medicines, manufactures for other brands and sells a small range of warmers, cooling packs and field kits.

It opens the way the drop above does: tap the bottle, the drop lands in the eye, and the ripple uncovers the homepage. Live at **[revorahealthcare.com](https://www.revorahealthcare.com)**.

## How a change reaches a visitor

<img src=".github/readme/filling-line.svg" width="100%" alt="A bottle filling line with four stations: edit in Studio, page updates, visitor enquires, team replies.">

**Edit in Studio.** Products, therapy areas and the WhatsApp messages live in Sanity at `/studio`. Nobody touches code to change a dosage or a pack photo.

**Page updates.** The site re-reads Studio every few minutes. One edit updates the product page, its search data, the sitemap, `/llms.txt` and `/llms-full.txt` together, so they can't disagree.

**Visitor enquires.** Eight forms post to one route, `/api/enquiry`. It checks for spam, emails the right inbox and files a copy in Studio.

**Team replies.** The copy waits under *Enquiries* as New, Contacted or Closed. If an email ever gets lost, the lead doesn't.

## Running it

```bash
npm install
cp .env.example .env.local
npm run dev
```

The site works with the values already in `.env.example`. Without mail settings, the forms open the visitor's own email app instead of failing.

| To switch on | Set |
|---|---|
| Enquiry emails | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` |
| Enquiry inbox and QR scan counts in Studio | `SANITY_API_WRITE_TOKEN` (Editor role) |
| One test inbox for every form | `ENQUIRY_TO` |

None of these belong in a `NEXT_PUBLIC_` variable.

## Where things are

| File | What it holds |
|---|---|
| `src/lib/sanity.ts` | The one query the whole catalogue comes from |
| `src/lib/enquiry.ts` | Every form: its fields, its subject line, its inbox |
| `src/lib/formulations.ts` | The approved formulations on the Manufacturing page |
| `src/lib/network.ts` | States and export markets. Add one and it appears on the map, in the lists and in the counts |
| `src/lib/seo.ts`, `src/lib/faqs.ts` | Titles, structured data, and the questions each page answers |
| `src/components/landing/intro.tsx` | The drop |
| `src/sanity/` | Studio: schemas, enquiry inbox, QR code sheet, insights |

## Pack QR codes

Cartons carry a short link, `/p/<product>`, not the page address. Pages can move; printed cartons can't. If a product is renamed, add the old name to `RENAMED_SLUGS` in `src/lib/catalogue.ts` and every carton already on a shelf keeps working.

## Before you push

`main` deploys to Vercel on its own, in about a minute.

```bash
npm run lint
npm run build
```

After a deploy that changes what pages say, `npm run indexnow` tells Bing to read them again. Google finds out by itself.

Medicine pages state only what is in Studio. If a claim isn't there, it doesn't go on the page.

<br>

<sub>© Revora Healthcare Private Limited</sub>
