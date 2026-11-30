# Acadex rebuild — open items

**Date:** 2026-11-30  
**Status:** decisions needed before the corresponding phase; none of these may be replaced by an invented fact in production.

The rebuild can start with the foundation while most items are open, using explicit draft placeholders that are never published. The items marked **blocking** must be answered before the phase that depends on them.

---

## A. Blocking decisions

### A1. Stack and branch base — before Phase 2

`DISCOVERY.md` §12 recommends **Next.js App Router + TypeScript + Tailwind + next-intl** on Vercel. The existing custom static generator can serve static pages and serverless endpoints, but it has no SSR/application runtime; the admin, auth and private delivery would require a bespoke framework around it.

**Decision (2026-11-30):**

- [x] **Next.js App Router + TypeScript + Tailwind + next-intl** on Vercel. The custom static generator is retired.
- [x] Base the rebuild on `content-redesign` (contains the completed content-page redesign, not yet merged). Tag `pre-rebuild` before the migration.
- [ ] Confirm whether `content-redesign` should be merged into `main` before the first production deploy, or whether the rebuild branch should merge directly.

**Safe default until answered:** build on `rebuild/funnel` from `content-redesign`; keep `main` as the production rollback. See `docs/superpowers/specs/2026-11-30-funnel-rebuild-design.md`.

---

### A2. Licence delivery flow and the `ACX-L` reference — **critical, before Phase 5**

The brief says the quiz success screen shows `ACX-L-XXXXXX`, and that “Mark paid” produces a private download link + activation code.

The desktop app does not accept `ACX-L`. Its existing, unchangeable activation format is:

- `ACX-R-…` — request code shown by the installed app, derived from the machine;
- `ACX-A-…` — signed, PC-bound activation code issued from that request code with the owner’s private key;
- the code is rejected on another PC;
- the plan is carried inside the signed code (`essentiel`, `plus`, `complet`);
- the key currently lives only on the owner’s PC.

The website cannot produce a working `ACX-A` code without both the customer’s `ACX-R` request code and the private key.

**Decision (2026-11-30): Option A.**

- [x] **`ACX-L` is only a lead/order reference.** Mark paid → private installer link + `ACX-L`; the customer installs, sends the `ACX-R` shown by the app; the owner issues the `ACX-A` with the existing offline tool. The signing key stays offline.
- [x] `ACX-L-XXXXXX` is a human-readable dossier reference, not an activation code.
- [x] The confirmation page displays it at quiz completion, clearly labelled “référence de dossier”.
- [x] The website shows it on the confirmation page; the admin includes it in the WhatsApp delivery message. No automatic customer e-mail in v1.

**Still open:**

- [ ] What expiry, if any, should a licence have? The desktop supports perpetual or dated codes; the current site markets “lifetime” (`B7`, `A10`).
- [ ] What happens on a second PC or a replacement PC? The current app binds one licence to one machine and requires a reissue (`B8`).
- [ ] Confirm the final French/English/Arabic wording that explains the `ACX-R` → `ACX-A` step to the customer (`B6`).

**Safe default until answered:** treat `ACX-L` as a reference only; never promise that it activates the app; never generate an activation code.

---

### A3. Private installer hosting — before Phase 5

The current `/download` is a public 307 to `https://acadex-backup.zglm.workers.dev/updates/latest`. A tokenized page in front of a public installer is not private.

**Decision needed:**

- [ ] Where will the installer live for private delivery? (Vercel Blob private store, Cloudflare R2 signed URL, another object store)
- [ ] Who uploads the installer and when? The desktop CI currently publishes to the public Worker feed.
- [ ] **Who disables or rotates the public Worker feed, and when?** This is an external desktop/ops change, not something the website can do. Until it happens, the installer remains publicly reachable and the launch is blocked.
- [ ] Who changes the desktop CI publish target to the private object store?
- [ ] Link lifetime (one hour, 24 hours, 7 days) and whether links are one-use or reusable until expiry.
- [ ] Object-store credentials and bucket/container names.

**Safe default until answered:** no private delivery implementation; no public download re-enabled; do not claim the installer is private.

---

### A4. Database, rate limiting and background jobs — before Phase 4

The brief requires `leads`, `lead_events`, `orders`, admin sessions and per-IP rate limiting. The current site has none of these.

**Decision needed:**

- [ ] Database provider: Vercel Postgres/Neon, Supabase, or another Postgres.
- [ ] Shared rate-limit store: Upstash Redis, Vercel KV, or database-backed counters.
- [ ] Migration ownership and backup/restore policy.
- [ ] Whether production data may be stored in the EU/US region; any Tunisian data-residency requirement.
- [ ] Retention period for leads and lead events.
- [ ] Deletion/erasure procedure for a prospect who asks.

**Safe default until answered:** schema drafted against Postgres, migrations run only on a local/dev database.

---

### A5. Owner notification channels — before Phase 4

A lead must be saved even if notification fails.

**Decision needed:**

- [ ] E-mail provider and verified sender domain (e.g. Resend, Postmark, SMTP).
- [ ] Destination address for new-lead and paid-order notifications.
- [ ] Telegram bot token + chat ID, if Telegram is still wanted.
- [ ] Notification language(s): French only, or the visitor’s language too.
- [ ] Whether the customer receives an automatic confirmation e-mail/SMS, and from which address/number.
- [ ] Failure handling and retry policy.

**Safe default until answered:** save the lead; log notification failure; show direct WhatsApp/phone contact; no automatic customer e-mail.

---

### A6. Meta Pixel, CAPI and consent — before Phase 6

**Decision needed:**

- [ ] Meta Pixel ID and CAPI access token.
- [ ] Test event code for staging.
- [ ] Domain verification method for the final domain.
- [ ] `CONSENT_MODE`: `notice` or `opt-in`.
- [ ] Consent banner/copy and whether the Pixel loads before consent.
- [ ] Whether the existing Plausible/Umami/GA4 layer is retained alongside Meta, or retired.
- [ ] Which events map to which Meta standard events (`Lead`, `Contact`, `Purchase`) and which are custom.
- [ ] Value/currency sent with `Purchase` (TND only).
- [ ] Whether `Purchase` is sent when the admin marks paid, when payment is actually received, or both.

**Safe default until answered:** no Pixel loaded; CAPI code behind a disabled flag; source data captured first-party only.

---

### A7. Domain and URLs — before Phase 7, earlier if possible

**Decision needed:**

- [ ] Final custom domain (the current origin is `https://acadex-rust.vercel.app`).
- [ ] Whether to preserve the current trailing-slash URLs (`/fr/tarifs/`) for SEO or normalize to `/fr/tarifs`.
- [ ] Redirect map from old French/Arabic content slugs to the new routes.
- [ ] Whether the current Vercel preview domain should redirect permanently to the final domain.
- [ ] Canonical host (`www` or apex).

**Safe default until answered:** keep existing French/Arabic slugs and trailing slashes; use an environment-configured canonical origin.

---

### A8. Admin authentication and access — before Phase 5

**Decision needed:**

- [ ] Owner/admin account e-mail or username.
- [ ] Password delivery method (never by e-mail in plain text; use a one-time setup link).
- [ ] Whether to require TOTP two-factor authentication (recommended).
- [ ] Whether to allow multiple admin accounts or a single owner account.
- [ ] Session duration and “remember this device” policy.
- [ ] IP allowlist or Vercel protection in addition to login.
- [ ] Who may export leads/orders and view phone numbers.

**Safe default until answered:** one owner account, password hash + signed HttpOnly session, TOTP-ready, no public signup, `/admin` noindex and `Disallow`.

---

### A9. Payment and invoicing — before Phase 5

The brief moves payment to after the demo. The current site mentions cash or D17 in Tunisia and “no payment at order”.

**Decision needed:**

- [ ] Exact payment methods after the demo: cash, D17, bank transfer, payment link, other.
- [ ] RIB/bank details or payment-link provider (and whether a payment link is generated per order).
- [ ] Who confirms receipt of payment and what proof is required before “Mark paid”.
- [ ] Invoicing details: legal entity name, matricule fiscal, address, invoice numbering, VAT treatment if any.
- [ ] Whether the website issues an invoice/receipt or only the owner does.
- [ ] What happens if payment fails or is reversed after a licence is issued.
- [ ] Whether prices are final at 150 / 249 / 299 DT.

**Safe default until answered:** no online payment integration; admin records “paid” manually after owner confirmation; no invoice generated by the website.

---

### A10. Legal identity, terms and privacy — before Phase 7

The current page contains a `TODO_OWNER` comment for the legal identity. The site has no legal pages.

**Decision needed:**

- [ ] Legal entity name, form, matricule fiscal, registered address, contact e-mail/phone.
- [ ] Final terms of sale, including the “no refund after activation” wording.
- [ ] Refund/cancellation policy and any statutory consumer rights.
- [ ] Privacy policy: data collected, purposes, legal basis, retention, processors, transfers, rights, contact.
- [ ] Cookie policy and consent wording.
- [ ] Lawyer review of the final French/Arabic/English legal copy.
- [ ] Whether “lifetime licence” is the approved commercial wording and what it legally means.
- [ ] Whether the site must display a company registration or tax identifier.

**Safe default until answered:** no invented legal identity; legal pages stay unpublished/draft; the current unverified terms are not treated as approved.

**Current site wording that needs review:** “Pas de remboursement après l’activation”, “licence à vie pour un PC”, “paiement en espèces ou par D17”, “support prioritaire” and the cloud-backup claims.

---

### A11. Callback promise — before Phase 3

The success screen must show a `CALLBACK_PROMISE` config value. No delay has been approved.

**Decision needed:**

- [ ] Exact promise, in French/English/Arabic, e.g. “Nous vous appelons sous 2 heures ouvrées”.
- [ ] Business hours, time zone (Tunisia) and working days.
- [ ] Whether the promise applies to all leads or only during office hours.
- [ ] Fallback wording when the promise cannot be met.

**Safe default until answered:** “Nous vous contactons pour convenir d’un créneau” with no time guarantee; the specific promise is not published.

---

### A12. Demo scheduling — before Phase 3

The funnel says “owner demo call”. The mechanism is not specified.

**Decision needed:**

- [ ] Booking method: WhatsApp, phone, Calendly/Cal.com, or a manual callback.
- [ ] Available days/hours and expected demo length.
- [ ] Whether the demo is a live video call, a screen share, or a phone walkthrough.
- [ ] Whether a recording or the existing 3:21 video is sent before the call.
- [ ] Language(s) of the demo (French, Arabic, English).

**Safe default until answered:** WhatsApp/phone contact; no calendar integration; no promised slot.

---

### A13. Quiz scoring and recommendation config — before Phase 4

The brief says the pack recommendation and lead score are driven by config.

**Decision needed:**

- [ ] The five questions and their answer options in French, English and Arabic.
- [ ] Which answers recommend Essentiel, Plus or Complet (the desktop tier matrix can guide this).
- [ ] Score weights and the threshold for “hot/warm/cold”.
- [ ] Whether the result page shows the recommended pack price or only the pack name.
- [ ] Whether the visitor can override the recommendation.
- [ ] Whether quiz answers are stored individually in `lead_events` or only the final score.

**Safe default until answered:** config file with the five questions and conservative weights; no invented “best for you” guarantee.

---

### A14. Contact details confirmation — before Phase 2/3

The repository currently uses:

- Mohamed Ncib
- Sousse, Tunisia
- WhatsApp / phone: +216 55 518 492
- e-mail: mohamedncib900@gmail.com

**Decision needed:**

- [ ] Confirm each value is still the public sales/support contact.
- [ ] Confirm the WhatsApp number is on WhatsApp Business and can receive lead notifications.
- [ ] Confirm whether a separate support e-mail/phone should replace the personal ones.
- [ ] Confirm the public display name (“Mohamed Ncib” / “Acadex” / company name).

**Safe default until answered:** reuse the existing published values only where they already appear; do not add new contact channels.

---

### A15. Existing Notion leads and orders — before Phase 5

Today every order is written to Notion (`api/order-notion.js`). The rebuild introduces its own Postgres `leads` and `orders`.

**Decision needed:**

- [ ] Is the new admin allowed to start empty, with the Notion database kept as a read-only archive? (design default)
- [ ] Or should a one-time import preserve existing references, customers and notes? If so, confirm the export, the fields to keep and who reviews the import.

**Safe default until answered:** no import. The new admin starts with new leads. Old Notion rows stay read-only; no historical notifications or Meta Purchase events are fired.

---

## B. Content, claims and assets

### B1. Founder section — before Phase 3

**Decision needed:**

- [ ] A real founder photo (portrait, usage rights, preferred crop).
- [ ] Approved biography: role, years of experience, why Acadex exists.
- [ ] Whether to name Sousse and the founder on the site.
- [ ] Whether the founder photo can be used in Meta ads.

**Safe default until answered:** omit the photo; use only the already published, factual founder paragraph.

---

### B2. Testimonials, client names and logos — before Phase 3

There are **no** real testimonials in the repository. The hidden block contains only `TODO_OWNER`.

**Decision needed:**

- [ ] Real quotes, names, roles, schools and cities, with written permission.
- [ ] Whether the school name/logo may be public.
- [ ] Whether a quote can be translated into English/Arabic.
- [ ] If none: confirm that the section stays absent.

**Safe default until answered:** no testimonials, no logos, no “trusted by” claim.

---

### B3. Product-claim verification — before Phase 3

The current copy makes claims that must be checked against the current desktop build. These are not marketing liberties; they are product facts.

- [ ] Cloud backup is encrypted and restores on another PC.
- [ ] Local backups are automatic daily, keep the last 7, and restore in one click.
- [ ] Excel import exists and is in Plus (not Essentiel).
- [ ] Audit log exists and is in Complet.
- [ ] Whiteboard exists and is in Complet.
- [ ] Advanced income analytics/reports exist and are in Complet.
- [ ] Timetable conflict detection exists.
- [ ] Attendance sheets print.
- [ ] Receipts are numbered.
- [ ] Teacher pay supports percentage, fixed, per-student and hybrid rules.
- [ ] Updates are delivered from inside the app.
- [ ] Windows 10/11 64-bit is the supported platform.
- [ ] The desktop interface is French only.
- [ ] Installer size/version and app version shown on the site.
- [ ] “No trial” and the activation-screen behaviour.
- [ ] “One PC per licence”.
- [ ] Any support-response or priority-support claim.

**How the register is seeded:** the builder checks each statement against the current desktop code or an approved capture. Facts that can be verified are marked `verified` and may be published with neutral wording. Anything comparative, statistical, guaranteed or legal stays `pending` until the owner approves it with a date and source. The existing FR/AR pages are source material, not approval.

**Safe default until answered:** publish only builder-`verified` factual claims; omit pending claims, unverified numbers, guarantees and superlatives. The owner reviews the pending list before launch.

---

### B4. Screenshots and showcases — before Phase 3

Six app screenshots exist: students, timetable, attendance, receipts, payroll, finance. The brief asks for four showcases.

**Decision needed:**

- [ ] Which four screens should be showcased on the home page.
- [ ] Which screens should illustrate the school vs centre segment pages.
- [ ] Whether new captures are needed (e.g. offline/data safety, dashboard, receipts print, cloud restore).
- [ ] Permission to use the screenshots in Meta ads.
- [ ] Whether any visible school/student data in the captures is real and needs anonymization.

**Safe default until answered:** use the six existing captures, with no invented UI or fake data.

---

### B5. Demo video — before Phase 3

`assets/demo.mp4` is 1920×1080, 3:21, H.264, 18.3 MB, with **no audio**. The brief says “video poster only until tap” and removes the nine-step transcript.

**Decision needed:**

- [ ] Confirm the current video may still be published.
- [ ] Whether to keep the 3:21 version or produce a shorter cut for the funnel.
- [ ] Whether captions/subtitles are required (French, English, Arabic).
- [ ] Whether a new poster is needed for the new design.
- [ ] Whether the video autoplays on tap or opens in a fullscreen overlay (brief bans popups; an in-page player is safer).
- [ ] Whether the video should be on the home page, segment pages, result page, or only the demo step.

**Safe default until answered:** poster + click-to-play in place; no transcript; no autoplay; only if the owner approves the current recording.

---

### B6. Native review of Arabic and English — before Phase 7

**Decision needed:**

- [ ] A native Tunisian Arabic reviewer for all quiz, result, pricing, legal and feature copy.
- [ ] An English reviewer for product/marketing terminology.
- [ ] Approved Arabic product terms (e.g. “pack”, “licence”, “offline”, “callback”, “receipt”).
- [ ] Confirmation that Arabic uses Latin “Acadex”, Latin digits and `DT`.
- [ ] Confirmation that RTL screenshots/diagrams mirror correctly.

**Safe default until answered:** machine-quality drafts marked as drafts; not published as final.

---

### B7. Pricing, packs and Excel import — before Phase 3/4

**Decision needed:**

- [ ] Confirm Essentiel 150 DT, Plus 249 DT, Complet 299 DT.
- [ ] Confirm Excel import belongs to Plus (as the desktop tier matrix currently indicates).
- [ ] Confirm whether attendance-sheet Excel export is Complet-only.
- [ ] Confirm whether cloud backup is Plus and Complet.
- [ ] Confirm there are no hidden fees, installation fees or taxes added at payment.
- [ ] Confirm whether upgrading is the price difference or a full new pack price.

**Safe default until answered:** use the current TND prices and the existing pack matrix; do not add fees or discounts.

---

### B8. Second PC, replacement PC and transfers — before Phase 5

**Decision needed:**

- [ ] Can a licence be moved to a replacement PC? At what cost?
- [ ] Can one school use two PCs? Is there a second-licence price?
- [ ] How is a machine reset/reinstall handled?
- [ ] What happens if the customer’s disk dies and `licence.json` is lost?

**Safe default until answered:** one PC per licence; contact support for a replacement; no automated transfer.

---

### B9. Existing content pages and blog — before Phase 3

**Decision needed:**

- [ ] Keep the four feature pages and both segment pages, restyled, in all three languages.
- [ ] Keep the pricing page and its comparison table (the home comparison table is removed).
- [ ] Confirm the five draft articles stay unpublished (the new brief does not ask for a blog).
- [ ] Confirm whether the old `/blog` navigation should disappear.

**Safe default until answered:** keep the published FR/AR pages, translate them, leave drafts unpublished, remove blog navigation.

---

### B10. Missing legal pages — before Phase 7

**Decision needed:**

- [ ] Which pages are required: mentions légales, privacy, terms/CGV, cookie policy, maybe licence agreement.
- [ ] Who supplies the final copy.
- [ ] URLs/slugs in FR/EN/AR.
- [ ] Whether a footer link to each is mandatory in every locale.

**Safe default until answered:** create routes and draft skeletons only; do not publish legal text as final.

---

## C. Technical and operational decisions

### C1. Lead and order data model details

- [ ] Does `leads` store quiz answers inline, in `lead_events`, or both?
- [ ] Does `orders` belong to a lead, or can it exist independently?
- [ ] What are the lead statuses? Suggested: new, contacted, demo booked, demo done, won, lost, spam.
- [ ] What are the order statuses? Suggested: pending, paid, delivered, refunded, cancelled.
- [ ] Is `ACX-L` stored on the lead or the order?
- [ ] Are notes append-only or editable?
- [ ] What does CSV export include, and should phone numbers be masked by default?

**Safe default until answered:** schema with the brief’s minimum fields; statuses configured in code and documented; append-only notes; masked phone in list, full phone in authorised detail.

---

### C2. Idempotency and duplicate protection

- [ ] Confirm that `event_id` is generated client-side per quiz completion and reused for the Lead event.
- [ ] Confirm the deduplication window (e.g. 24 hours) for repeated submissions.
- [ ] Confirm what happens when the same phone submits twice with a new `event_id` (new lead or merge?).
- [ ] Confirm whether `Purchase` can fire more than once for the same order.

**Safe default until answered:** unique `event_id`; duplicate `event_id` returns the existing lead; a new `event_id` creates a new lead; `purchase_sent_at` prevents duplicate Purchase.

---

### C3. Analytics source persistence

- [ ] First-party cookie or `localStorage` for the 30-day UTM/`fbclid` store.
- [ ] Cookie name/domain/SameSite/expiry.
- [ ] Whether consent mode gates the source store too.
- [ ] Whether the source is attached to the lead and shown in admin.

**Safe default until answered:** first-party, Secure, SameSite=Lax cookie for 30 days; attached to the lead; no third-party storage.

---

### C4. Security hardening

- [ ] CSRF strategy for admin mutations.
- [ ] Password reset flow and e-mail sender.
- [ ] TOTP/recovery codes.
- [ ] Admin session revocation.
- [ ] Audit log retention and who can read it.
- [ ] Rate-limit thresholds for leads and admin login.
- [ ] WAF/bot protection (Vercel Firewall, Turnstile, etc.).
- [ ] Secret storage and rotation.

**Safe default until answered:** CSRF tokens, HttpOnly/Secure/SameSite session cookie, login rate limit, no public signup, audit table.

---

### C5. Notification templates

- [ ] Owner notification template (which fields; whether phone is shown in full).
- [ ] Customer confirmation template (if any).
- [ ] WhatsApp message generator template for delivery.
- [ ] Whether messages are in the visitor’s language or French only.
- [ ] Whether Telegram messages include PII.

**Safe default until answered:** owner notification in French with lead reference; customer confirmation only on-screen; WhatsApp generator in the visitor’s language.

---

### C6. Accessibility and performance budgets

The brief requires Lighthouse/accessibility budgets but gives no numbers.

**Decision needed:**

- [ ] Target WCAG level (recommended 2.2 AA).
- [ ] Lighthouse mobile score floors (e.g. Performance ≥ 90, Accessibility ≥ 95, Best Practices ≥ 95, SEO ≥ 95).
- [ ] Maximum JS/CSS/image budgets.
- [ ] Reduced-motion and keyboard requirements.
- [ ] Tested browsers/devices, including 360 px width and RTL.

**Safe default until answered:** WCAG 2.2 AA, Lighthouse Performance/Accessibility/Best Practices/SEO ≥ 90 on mobile for key pages, no layout shift, no autoplay.

---

### C7. Hosting and CI

- [ ] Vercel plan and environment (production/preview/development).
- [ ] GitHub branch protection and required checks.
- [ ] Database preview branching.
- [ ] Backup schedule and restore drill.
- [ ] Error monitoring (Sentry or Vercel logs).
- [ ] Uptime/alerting for lead notifications.
- [ ] Whether the old static deployment should remain as a rollback.

**Safe default until answered:** Vercel preview + production, migrations run manually in CI, daily database backup, error logs only.

---

### C8. Consent and legal analytics details

- [ ] `CONSENT_MODE=notice` or `opt-in`.
- [ ] Consent banner text and placement.
- [ ] Whether Meta Pixel is blocked before consent.
- [ ] Whether CAPI is allowed server-side under the chosen basis.
- [ ] Data-processing agreement with Meta and the e-mail provider.
- [ ] Whether the site needs a cookie table in the privacy policy.

**Safe default until answered:** `notice`; no Pixel until consent; CAPI behind the same flag; cookie table in the privacy draft.

---

## D. Suggested order of resolution

1. **A1** stack/branch.
2. **A14** contact details, **A12** demo method, **A11** callback promise.
3. **B1–B5** founder/claims/screenshots/video, **B7** pricing.
4. **A2–A5** licence flow, installer hosting, database, notifications, **A15** old Notion data.
5. **A8** admin auth, **A6** Meta, **C1–C5** data/security details.
6. **A9–A10** payment/legal, **B6/B10** native/legal copy.
7. **A7** domain and redirects, **C6/C7** quality and hosting, then launch.

Until an item is answered, the implementation must use an explicit placeholder in the design/spec or omit the claim from production. A placeholder must never be published as if it were a real fact.
