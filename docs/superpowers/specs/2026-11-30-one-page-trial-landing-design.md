# Acadex site — one page around the free trial — Design

Date: 2026-11-30
Status: Approved by the owner, 2026-11-30 (with the story of §5 added the same day)
Repo: `D:\Acadex` — live branch `main` (pushing it publishes the site)
Goes with: `D:\School Management System\docs\superpowers\specs\2026-11-30-trial-first-activation-design.md` (the app's trial; approved 2026-11-30)
Supersedes: `2026-11-30-funnel-rebuild-design.md` (draft, on `content-redesign`) — see §11

## 1. Decision log

| Decision | Choice | Made by |
| --- | --- | --- |
| Shape of the site | One page per language; fewer pages | Owner, 2026-11-30 |
| What the page is built around | The six steps: install → use 3 days → choose a plan → we call → pay once → receive the activation code | Owner, 2026-11-30 |
| The story the page tells | Who it is for → their problem → what Acadex brings → the result, before the steps and the plans | Owner, 2026-11-30 |
| The licence | One payment, for life — said wherever a price or a step is shown | Owner, 2026-11-30 |
| Ordering | A form on the page: plan, name, phone. The order reaches Notion with the machine's request code. Nothing is activated by ordering | Owner, 2026-11-30 |
| Design | Refactored: new look, clearer reading, new sections | Owner, 2026-11-30 (the look itself is the builder's, §8) |
| How it is built | The existing static generator, from `main` | Builder's call |
| Languages | French, Arabic, English stay, one page each | Builder's call |
| Prices | Dinars only; the country and currency picker goes | Builder's call (the owner's brief of the same day, recorded in `DISCOVERY.md` §4, already asked for it) |
| The other pages | The 14 segment / feature / pricing pages are removed and redirected into the page | Builder's reading of « reduce pages, one page » — **to confirm**, §12 |
| The funnel-rebuild draft | Not built: no quiz, no admin, no database, no private download | Builder's reading of the new direction — **to confirm**, §12 |

## 2. Intent

The live page sells a download that stops at a code screen, and says in two
places that there is no trial. From the app's next release that is false: a
school installs, works three days with everything open, then chooses a plan.

The page must make that path obvious in one scroll: what Acadex does, that
trying it costs nothing and needs nobody's permission, what happens after the
three days, and that the payment is made once for a licence that never expires.
A visitor arriving from the app's plan button must land in the order form,
already on their plan, with nothing to type but a name and a phone number.

## 3. Goals, non-goals, anti-goals

**Goals**

1. One page per language holds everything a school needs to decide.
2. The page tells, in this order: who Acadex is for, the problem they live with, what Acadex brings, and the result. Then the six steps, in the app's order and words.
3. The first button of the page starts the trial (the download). No code, no card, no form before it.
4. Every plan button opens the order form on that plan; a link `#order-<plan>` does the same (the app relies on it).
5. An order arriving from the app carries the request code into Notion without the visitor typing it.
6. « Un seul paiement, licence à vie » is read at least in the hero, the steps, the plans and the order form.
7. Readable on a phone and on an old office screen, in French, English and right-to-left Arabic.

**Non-goals**

- A quiz, an admin area, a database, a private download, online payment, server-side tracking.
- A blog. The five draft articles stay drafts.
- Any change to the worker or to the app.

**Anti-goals**

- The page promises a trial before the installer on the feed has one.
- A testimonial, a number of schools, a rating or a deadline that is not real.
- The app's order link stops opening the form, even for a day.
- An old address (a feature page, the pricing page) ends on a 404.

## 4. Approaches

**A. Rebuild the page inside the existing generator (chosen).** `src/page.html`,
the three `src/i18n/*.json`, `assets/site.css` and `assets/site.js` are
rewritten; `scripts/build.mjs`, the order route, the security headers and the
`node --test` suite are kept and adapted. One static page needs no framework,
and what must keep working (the order form, the hash link, three languages) is
already there and tested.

**B. The Next.js rebuild of the funnel draft.** Rejected with the draft: its
runtime, database and admin exist to serve a quiz funnel and a private delivery
that the trial makes unnecessary.

**C. Patch the copy of the live page.** Rejected: the owner asked for the design,
the sections and the legibility to be redone, and the live page's structure
(download-first, 14 blocks, dark only) is what hides the new path.

## 5. The page

Order of the sections. Ids are kept where they exist so old anchors still work.

```
┌─ header (sticky) ───────────────────────────────────────────────────────────┐
│ Acadex   Pour qui · Ce qu'Acadex apporte · Comment ça marche · Plans · FAQ  │
│                                                              FR·AR·EN       │
│                                              [ Essayer 3 jours gratuits ]   │
├─ 1. hero  #top ─────────────────────────────────────────────────────────────┤
│ Toute votre école sur votre PC.                                             │
│ Essayez tout pendant 3 jours, gardez-le à vie.                              │
│ Élèves, planning, présences, reçus et paie des professeurs — sans Internet. │
│ [ Télécharger — 3 jours gratuits ]   [ Voir les plans ]                     │
│ Sans carte · sans code · sans inscription · Windows 10 / 11                 │
│ Ensuite : un seul paiement, licence à vie.            [ app screenshot ]    │
├─ 2. for whom  #who  — THE TARGET ───────────────────────────────────────────┤
│ Écoles privées · centres de formation · centres de soutien · centres de     │
│ langues. Pour la direction et le secrétariat qui tiennent tout à la main.   │
├─ 3. the problem  #problem ──────────────────────────────────────────────────┤
│ Cahiers, feuilles volantes, fichiers Excel dispersés :                      │
│ five pains, one line each (table below)                                     │
├─ 4. what Acadex brings  #features  — THE VALUE ─────────────────────────────┤
│ the same five, answered one by one, each with a real screenshot             │
├─ 5. the result  #result ────────────────────────────────────────────────────┤
│ Avant → Avec Acadex : the same five, as what the school has at the end      │
├─ 6. the six steps  #how ────────────────────────────────────────────────────┤
│ ① Installez      ② Utilisez 3 jours   ③ Choisissez votre plan               │
│ ④ Nous vous appelons   ⑤ Vous réglez une fois   ⑥ Vous recevez votre code   │
│ ───────────  Un seul paiement. Une licence à vie.  ───────────              │
├─ 7. plans  #plans ──────────────────────────────────────────────────────────┤
│ Essentiel 150 DT │ Plus 249 DT (450) │ Complet 299 DT (600)                 │
│ paiement unique · licence à vie            [ Choisir ce plan ] ×3           │
│ ▸ Comparer les plans en détail (closed by default)                          │
├─ 8. questions  #faq ────────────────────────────────────────────────────────┤
├─ 9. last call  #get  +  contact  #contact ──────────────────────────────────┤
│ [ Télécharger — 3 jours gratuits ]   WhatsApp · téléphone · e-mail          │
└─ footer ────────────────────────────────────────────────────────────────────┘
mobile: a bottom bar  [ Télécharger ]  [ Choisir un plan ]
```

**The story: target, problem, value, result.** Sections 2 to 5 are one thread.
The same five subjects come back in the same order in the problem, the value and
the result, so a reader who recognises their own pain in section 3 finds its
answer in section 4 and what they end up with in section 5. In French (Arabic
and English say the same):

| | The problem (3) | What Acadex brings (4) | The result (5) |
| --- | --- | --- | --- |
| Paiements | Les paiements sont dans un cahier ou un fichier Excel : savoir qui doit encore demande de tout reprendre. | Chaque paiement est enregistré, son reçu s'imprime, les retards s'affichent d'eux-mêmes. | Vous savez chaque jour qui a payé et ce qui reste à encaisser. |
| Paie des professeurs | Chaque mois, la part de chaque professeur se recalcule à la main. | Chaque professeur a sa règle — pourcentage, fixe, par élève ou par classe — et son solde. | Chaque professeur est payé au juste montant, avec son justificatif imprimé. |
| Emplois du temps | Une salle, deux classes à la même heure : on le découvre le jour même. | Un planning de la semaine qui signale les conflits de salles et de professeurs. | Un emploi du temps imprimé, sans double réservation. |
| Présences | Les présences sont sur des feuilles volantes qui se perdent. | L'appel à chaque séance, et des feuilles d'émargement prêtes à imprimer. | Un registre complet, par classe et par élève. |
| Sécurité des données | Un PC en panne, et l'année est perdue. | Tout est sur votre PC, sans Internet ; une sauvegarde et une restauration en un clic. La sauvegarde cloud vient avec le plan Plus. | Vos données se retrouvent sur un nouveau PC, et elles restent les vôtres. |

Rules for this thread:

- **The target** (section 2) names the four kinds of establishment the app's own setup offers — école privée, centre de formation, centre de soutien, centre de langues — and the people who use it: the direction and the secretariat. Two short cards, as today, no button but the page's own.
- **The problem** is written in the reader's words, with no figure and no exaggeration: these are the five things the app replaces.
- **The value** is the feature section: five cards, a real screenshot each, the plan that opens it marked on the card. Import Excel, analyses and reports are listed under the plans, not here — this section answers the five problems and nothing else.
- **The result** states what the school has, never a number: no « 10 heures gagnées », no percentage, no client count. It is shown as « Avant → Avec Acadex », the before taken from section 3.
- The former « your data » section is the fifth subject of this thread; its anchor `#data` stays on that card.

**The six steps, in French** (Arabic and English say the same):

| | Title | Line |
| --- | --- | --- |
| 1 | Installez | Téléchargez Acadex et installez-le sur votre PC Windows. Aucun code, aucune inscription. |
| 2 | Utilisez 3 jours | Tout est ouvert : saisissez vos vrais élèves, vos classes, vos paiements. |
| 3 | Choisissez votre plan | Dans l'application ou sur cette page. Laissez votre nom et votre téléphone. |
| 4 | Nous vous appelons | Pour confirmer votre plan et répondre à vos questions. |
| 5 | Vous réglez une fois | Un seul paiement. Pas d'abonnement, pas de renouvellement. |
| 6 | Vous recevez votre code | Collez-le dans Acadex : il est à vous, à vie. Tout ce que vous avez saisi reste en place. |

**What leaves the page:** the separate « your data » section (now the fifth subject of the story); the six-card feature grid (now five cards that answer the five problems); the country and currency chip and its dialog; the
trust strip of four metrics (its two true points — offline, no subscription —
move into the hero note); the « Pas de période d'essai » block; the founder
block and the hidden testimonial placeholder; the cinema overlay for the video
(the demo becomes a plain video with its poster, played in place); the nine-step
video transcript; the always-open comparison table (it stays, closed, under the
plans).

**The questions** (seven, rewritten): Y a-t-il un essai ? · Que se passe-t-il
après les 3 jours ? · Mes données sont-elles conservées ? · Comment se passe le
paiement ? · Y a-t-il un abonnement ? · Puis-je l'utiliser sur plusieurs PC ? ·
Faut-il Internet ? The answers state the app's real behaviour: after three days
the app is read-only and the data stays readable and can be backed up; a licence
is for one PC; cloud backup opens with the Plus plan.

## 6. The order form

Opened by any plan button or by `#order-essentiel` / `#order-plus` /
`#order-complet` (a bare `#order` opens it on Complet, as today).

```
┌ Votre plan : ( ) Essentiel  ( ) Plus  (•) Complet — 299 DT, une seule fois ┐
│ Nom           [__________________]                                         │
│ Téléphone     +216 [_____________]                                         │
│ Poste reconnu : ACX-R-7K2M-…            ← only with ?rc=                   │
│                      [ Envoyer ma demande ]                                │
│ Rien n'est payé maintenant. Nous vous appelons d'abord.                    │
└────────────────────────────────────────────────────────────────────────────┘
after sending:
  Demande reçue — référence ACX-O-XXXXXX
  ④ Nous vous appelons   ⑤ Vous réglez une fois   ⑥ Vous recevez votre code
  from the site: [ Télécharger — 3 jours gratuits ]  (start the trial meanwhile)
  from the app:  « Gardez Acadex ouvert : vous collerez votre code sous
                   "J'ai mon code". »            (no download button)
```

- `rc` (the request code, `ACX-R-…`) is read from the address, shape-checked, shown as one quiet line and sent as `request_code`. A malformed `rc` is dropped silently — the order must still go through.
- `from=app` only changes the words of the confirmation.
- The order goes to `/api/order-notion`, as today. The route stores the request code in a column whose name contains « code », « demande » or « request »; when the table has none, it writes the code into the page's text. The owner has nothing to prepare.
- The form's wording never says « commander » or « acheter » on its button, and states that nothing is paid at this step.
- What exists today and stays: the hidden field for robots, the limits per visitor, the fallback screen with direct contact when the route fails, the reference `ACX-O-…`.

## 7. Addresses

| Address | After |
| --- | --- |
| `/` | unchanged: to `/ar/`, `/en/` or `/fr/` from the browser's language, query string kept |
| `/fr/` `/ar/` `/en/` | the one page |
| `/download` | unchanged, public |
| `/fr/tarifs/`, `/ar/الأسعار/` | 301 to the page's `#plans` |
| the four feature pages, each language | 301 to the page's `#features` |
| the two segment pages, each language | 301 to the page's `#who` |
| anything else | the 404 page, which links to the three languages |

The sitemap lists three addresses. `hreflang` and `x-default` stay on the three
pages. The structured data keeps the organisation, the software with its three
offers in dinars, and the questions exactly as shown on the page. The share
images are redrawn (`scripts/og.mjs`).

Removing the 14 pages removes them from search results over the following
weeks; their visitors arrive on the page's matching section instead.

## 8. The look

> **2026-12-01 — superseded.** The owner rejected the restrained look below the day it went live (« like a landing page from 2000 »). Its palette and fonts are replaced by the redesign on `landing/modern-look`:
> Bricolage Grotesque (headings) and Geist (text) for French and English, Alexandria for Arabic; "bright, deep, alive" — a colour-field hero with the product window, cards with layered shadows, the six steps as one dark band, Complet as the deep gold card.

The builder's proposal; the owner corrects it on the preview.

- **Light by default.** The live site is dark only; the app's own screens and the office PCs it is read on are light. A light page with dark text is the largest single gain in legibility.
- **One accent**, the app's blue; gold only on the Complet plan, as in the app. The page and the app must look like one product.
- **Large type, short lines**: body text at 18 px, headings that state a fact, no paragraph over three lines on a phone.
- **The numbered line of the six steps is the page's signature**: horizontal with a connecting line on a wide screen, a vertical timeline on a phone. The same numbers ④⑤⑥ come back in the order confirmation.
- **Real screenshots of the app** (the marketing kit holds six) in the hero and the feature cards. No illustration standing in for the product, no emoji as icons.
- **Arabic is laid out with logical properties** (`inline-start` / `inline-end`), Latin digits, « Acadex » and « DT » in Latin letters.
- **Quiet motion**: a short reveal on scroll, switched off under `prefers-reduced-motion`. No autoplaying video.
- The stylesheet is rewritten, not patched: the live one is built for the dark, 14-block page.

## 9. The words

The page uses the app's vocabulary: « essayer », « garder », « choisir »,
« à vie », « une seule fois ». The three language files keep identical keys and
are complete. Nothing is claimed that the app does not do; no figure about
clients is shown.

## 10. Tests and publishing

The `node --test` suite is rewritten for the new page. It must hold at least:
the published files are up to date; the three languages have the same keys; one
`h1` per page; the sections in the order of §5 (target, problem, value, result, steps, plans); the five subjects present in the problem, the value and the result, in the same order; the six steps present and in order; every plan button names its
plan; the hash opens the form on the plan; `rc` is checked and sent; `from=app`
changes the confirmation; every removed address redirects; the sitemap has three
addresses; the sentences « pas de période d'essai » and « code d'activation est
nécessaire » appear nowhere; no inline script (the security policy forbids it).

Work happens on a branch from `main`. It is shown to the owner on the local
preview (`node scripts/preview.mjs`) before anything else. It is merged and
pushed to `main` — which publishes it — only when **both** are true: the app
release with the trial is on the installer feed, and the owner says go.

## 11. The other work in this repository

- `content-redesign` (7 commits ahead of `main`, not live) restyles the content pages this design removes. It is not merged. Its home-page changes (navigation with menus) do not apply to a one-page site.
- `2026-11-30-funnel-rebuild-design.md` and the plan `2026-11-30-foundation.md` describe the quiz funnel. This design replaces them; they get a first line saying so, and nothing in them is built.

## 12. Calls to check

1. **The 14 content pages are removed** and redirected into the page. They are the site's only long texts for search engines. Say so if any of them should stay.
2. **The quiz-funnel draft written this morning is dropped** in favour of this page.
3. Dinars only; the country and currency picker goes.
4. Light by default (§8).
5. The video is a plain player; the cinema overlay goes.
6. English keeps its page (today it has the home page only, as here).
7. The form says « Envoyer ma demande » and that nothing is paid at that step.
8. The story uses five subjects (payments, professors' pay, timetable, attendance, data safety), and its results are stated without any figure.

## 13. Left to the builder

- The exact Arabic and English of the new lines, checked against the French.
- The layout details inside each section, within §8.
- Whether the generator's content-page code (`scripts/content.mjs`) is deleted or left unused; the sources of the removed pages stay in the history either way.
- The names of the new translation keys.
