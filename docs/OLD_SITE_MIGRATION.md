# Moving the old site's data into the new site

Plan for Stage "5. Migration and SEO" (`../NEW_WEBSITE_PLAN.md` §9). Written 2026-12-15 from the
old database dump `../chargepluscscms-main/cms.sql` (MariaDB 10.11, dumped 2026-12-07) and the old
site's `public/uploads` folder.

## 1. What the old site holds

| Old table | Rows | Worth moving? |
|---|---|---|
| `products` | 187: **62 laptops**, **125 cameras/recorders** | **Yes: the main job** |
| `product_images` (gallery) | 89 images on 52 products | Yes |
| `product_categories` | 9 (only Laptop and Surveillance are used) | Map only |
| `blogs` | 7: 6 success stories + 1 announcement | Partly (see 3.3) |
| `services` | 8 | No: the new site has its own rewritten 8. Redirects only |
| `portfolios` | 5 (same clients as the success stories) | Redirects only |
| `partners` | 9 logos | No: the new site has 10 partners already |
| `sliders` | 6 images, no text | No |
| `youtube_videos` | 1 | No: the new site reads the YouTube channel itself |
| `abouts`, `contacts`, `socials`, `footers`, `settings`, `metas` | 1 each | Checklist only: compare with Site Settings by hand |
| `users`, `roles`, `permissions`, `translates`, `frontend_labels`, `countries`, … | — | No. Staff get fresh accounts in the new admin |

Uploads: 245 product images (43 MB), plus blog, portfolio and service images. All 275 product
image files the database points to are present in the old repo's `public/uploads/products`.

What the data looks like (it matters for the script):
- **Laptops** carry an HTML spec table with the same labels on 59 of 62: Brand, Processor,
  Processor Generation, Clock Speed, Cache, Memory Size/Technology/Clocking/Max, Hard Disk
  Capacity/Type/Number, Graphic Card/Memory, Display Size/Resolution, Cores, Threads. 3 use a
  different table layout and need a second parser or a manual fix.
- **Cameras and recorders** have no table, just free-text lines (`2MP Fixed IR Turret…`). The model
  is in the name (`CAMERA UNV UAC-132-F28 2.8MM`, `NVR…`, `XVR301-04G3`).
- The product texts were copied from another shop: **954 links to `alsahaba.com.eg`** inside the
  descriptions. Every link must be stripped (keep the text).
- Laptop Arabic names and descriptions are copies of the English (61 of 62). Camera Arabic names are
  real translations.
- Every laptop has a price and a higher `old_price`. Cameras have prices, no discounts. Nothing is
  unpublished or out of stock.
- **Meta texts are almost empty.** 0 of 187 products and 0 of 8 services have a meta description. Of
  the 7 blog posts, 3 have a real one (Canon Medical #9, Holoul Al Bayan #11 with Arabic, the partner
  announcement #13 with Arabic); the rest are empty or junk (`IP Camera Systesm UNiview`). The
  About page has a real EN/AR description. The site-wide `metas` row is still the template
  placeholder (`Your meta description goes here ...`). Meta keywords are filled but mostly junk
  (`["ul"]`, `[null]`), and Google ignores that tag anyway.
- **There are no alt texts at all.** The old tables have no alt column, and the product and blog
  texts contain no `<img>` tags.
- Old service Arabic titles are template leftovers (`إطار عمل Bootstrap`, `متجاوب بالكامل`), which
  is one more reason to keep the new services.

## 2. Mapping to the new site

### Products (187)
| Old | New |
|---|---|
| `name` / `name_ar` | `title` (EN/AR). Laptops: AR = EN, since the old AR was a copy |
| category Laptop | **Laptops** (`laptops`, under Laptops & PCs) |
| category Surveillance, name starts `CAMERA`/`CANERA` | **Cameras** |
| category Surveillance, name starts `NVR`/`XVR` | **Recorders** (channels from the model, e.g. `-08` → 8) |
| Brand row / name prefix (`UNV` → Uniview, Dell, HP, Lenovo, Microsoft) | `brand` (create missing Brands) |
| Model from the name | `sku` |
| `intro_text` | `summary` (cameras: first line of the description) |
| `description` | Rewritten to fit the new product page (decision D5): the spec table becomes `specs` rows, and the rest becomes a short `summary` plus a clean `description` (2–4 sentences plus key features as a list). The source text is reused, competitor links and inline styles removed |
| Spec table | `specs` rows on the category template: CPU family (Intel i5/i7, Ryzen…), memory GB, storage, graphics, screen inch; anything that doesn't fit stays as a free spec row |
| `image` + `product_images` | `images` → Media, with EN/AR alt text (see "Alt texts and meta texts") |
| `price` | **not imported**: `priceEgp` = 0, so the site shows "Ask for price" and Google gets no price (D2). Prices are entered in the admin after deploying |
| `old_price` | dropped |
| `is_available`, `featured` | `inStock`, `featured` |
| (none) | `condition`: laptops **used**, cameras and recorders **new** (D1) |
| slug | from the title, unique (`dell-latitude-5410`, `-2` on clashes) |

The 9 sample laptops from the seed are real old products. The import matches them by title and
updates them instead of creating duplicates.

### Posts and case studies
- The new site has 5 case studies for RMG, Evaco, Euronox, Canon Medical and Holoul Al Bayan. The
  import takes the old **cover images** where the new one is missing.
- **Full texts (2026-12-17):** the rewritten case studies were only ~20 words per section, while the
  old stories ran 600–1,100 words. `npm run old-site:stories` puts the whole old text back into
  challenge / solution / results, in both languages, from `data/old-site/stories/<slug>.<en|ar>.html`
  (EN from the old site; AR from the old site for Holoul Al Bayan and translated for the other four,
  whose old Arabic was the English text or Lorem Ipsum). Each old story embedded a Google Slides
  deck: it is kept in the new `presentationUrl` field and shown on the case study page. The script
  also corrects card texts that disagreed with the stories (Euronox: Cairo head office with every
  outdoor site linked to it over SoftEther VPN, not Alexandria; Holoul: Riyadh, not 6th of October;
  Evaco: 45 new of 77 cameras). Safe to rerun; it overwrites admin edits to those three sections of
  the five case studies.
- **Euronox correction (2026-12-19):** the old story said Euronox worked between Cairo and Dubai.
  It doesn't: it has a head office in Cairo and teams on outdoor sites, all connected to the head
  office over SoftEther VPN. The story files (EN + AR), the seed and `FACTS.euronox` now say that,
  and the first metric is "1 network linking every outdoor site to head office" instead of
  "2 countries". On an existing database, run `npm run old-site:stories` to apply it.
- The Insights page lists the case studies too, under **Success stories**, as the old blog did.
- **SFA** (old success story #14) has no new case study yet. Its text is good, but it has no Arabic
  version (the old AR copy is the English text), no summary or results numbers, and its embed is a
  Google Slides deck, not a YouTube video. Decision D3: import it as a **draft** case study (text split
  into challenge / solution / results, cover image kept, Slides deck linked) for the team to add
  Arabic, a summary and result numbers before publishing.
- The announcement **"Official partner of Kaspersky, Fortinet and Hikvision"** → an Insights post.
- The old success stories have no YouTube videos (their embeds are Google Slides decks, now in
  `presentationUrl`), so there are no videos to link.
- Case studies got drafts for this (migration `20261215_183154_case_study_drafts`): the five
  existing ones stay published; only published case studies are public.

### Alt texts and meta texts (decision D6)
Every image and every page the import creates gets alt text and meta texts in **both English and
Arabic**. The old site has almost none, so the import writes them from the product data: brand,
model, category, condition and the parsed specs. They are never left empty.

**Alt text** (Media `alt`, required and localized):
| Image | English | Arabic |
|---|---|---|
| Laptop, main photo | `Used Dell Latitude 5410 laptop` | `لابتوب Dell Latitude 5410 مستعمل` |
| Camera / recorder, main photo | `Uniview UAC-132-F28 2MP turret camera` | `كاميرا مراقبة Uniview UAC-132-F28 بدقة 2 ميجابكسل` |
| Gallery photos | the same, plus `– photo 2`, `– photo 3`… | the same, plus `– صورة 2`… |
| Case study / post cover | the case study or post title | its Arabic title |

Brand and model names stay in Latin letters in the Arabic text, as people search for them that way.

**Meta texts** (the SEO tab: `meta.title`, `meta.description`, `meta.image`):
| Imported item | Meta title (≤ 60 chars, ` \| Charge+` included: the site uses `meta.title` as the whole page title) | Meta description (≤ 155 chars) |
|---|---|---|
| Laptops | `Dell Latitude 5410 – Core i5 10th Gen, 16GB, 256GB SSD` | `Used Dell Latitude 5410: Intel Core i5 10th Gen, 16GB RAM, 256GB SSD, 14" FHD. Tested and ready, from Charge+ in Cairo. Ask for a price.` + Arabic |
| Cameras / recorders | `Uniview UAC-132-F28 – 2MP Turret Camera, 2.8mm` | resolution, lens, night vision / channels, "new", Charge+ supply and installation in Egypt + Arabic |
| SFA draft case study | from its title | from its new summary (written with the import) |
| Partner announcement post | its title | the **old site's own EN/AR meta description** (real, good text); the English one is too long, so only its whole first sentence is kept |
| Products already in the new site (seeded stock) | from **their own** title and specs, not the old listing's (the old listing of the same model often had another processor) | the same |
| `meta.image` | the item's main photo | |

Rules:
- **Fill only empty fields.** The import never overwrites a meta text or alt text someone has
  already typed in the new admin. That also covers the 5 rewritten case studies and the 9 seeded
  laptops; their empty meta fields get generated text, existing text is kept.
- The old meta descriptions of Canon Medical (#9) and Holoul Al Bayan (#11) are **not** copied: the
  new case studies were rewritten (the old Canon text calls them "a Medical Technology client"),
  so their meta texts come from the new summaries instead. The old texts are listed in the dry-run
  report in case you want to paste them by hand.
- Old meta keywords are dropped (Google ignores them, and the new site has no keywords field).
- Lengths are checked: titles over 60 or descriptions over 155 characters are shortened at a word
  boundary and listed in the dry-run report.
- Values that come from specs the parser couldn't read are left out of the text, never guessed.

### Logo, icon and favicon: not touched
The new site's brand stays exactly as it is. The import **never** changes:
- the logo (`src/components/brand/logo.tsx`, `plus-mark.tsx`, `public/brand/`)
- the icon and favicon (`src/app/icon.svg`, `favicon.ico`, `apple-icon.png`)
- the Site Settings global (logo, contact details, social links, footer)

It imports no images from the old `settings`, `footers`, `sliders`, `partners` or `abouts` tables,
and it doesn't write to any code or `public/` file: it only adds and updates database entries and
files in the media folder.

### Redirects (301), generated by the script into the Redirects collection
| Old URL (both `/en` and `/ar`) | New URL | Count |
|---|---|---|
| `/{l}/products/details/{id}` | `/{l}/products/{slug}` | 374 |
| `/{l}/services/details/{id}` | `/{l}/services/{slug}` (hand-made table of 8) | 16 |
| `/{l}/blogs/details/{id}` | the case study or post | 14 |
| `/{l}/blogs`, `/{l}/portfolio`, `/{l}/home`, `/{l}/about`, `/{l}/products`, `/{l}/services`, `/{l}/contact` | the matching new page | ~14 |
| `/youtube-videos/*`, `/industries/*` | already in `next.config.ts` | — |

## 3. How the import works

1. **Export** (`scripts/old-site/export.sh`): loads a dump into a throwaway local MariaDB container
   and writes `old-site.json` (the tables above only). This needs no MySQL code in the website.
2. **Import** (`npm run old-site:import -- --data data/old-site/old-site.json --uploads <old
   uploads folder> [--dry-run] [--refresh]`; the defaults are those two paths): uses the Payload Local API (same way as the seed), so hooks,
   validation, image resizing and Arabic/English all behave like an edit in the admin.
   - **Safe to run again:** it matches by slug / title / redirect `from` and updates instead of
     duplicating. Running it twice gives the same result.
   - **--refresh** rewrites the generated texts and specs of products the import created (after a
     parser fix); it overwrites admin edits to those texts, never prices, stock or images.
   - Old gallery images live in `uploads/products/<old product id>/`; main images in `uploads/products/`.
   - **Report:** `data/old-site/import-report.md` (`import-report-dry-run.md` for a dry run).
   - **Dry run** writes a report and changes nothing: counts per collection, products whose specs
     didn't parse, missing images, stripped links, slug clashes, every redirect, and every generated
     alt and meta text (EN/AR) with its length, so they can be read before anything is written.
3. **Tests:** `tests/int/old-site.int.spec.ts` covers the parsers, plan, alt/meta text builders
   (both languages, length limits, no competitor links), the SFA split and the redirect plan, on
   real rows in `tests/fixtures/old-site-sample.json`. `tests/e2e/old-site.e2e.spec.ts` checks that
   old URLs answer with a permanent redirect (308) to a page that returns 200 (skipped when the import
   hasn't been run on the database).

## 4. Getting it onto the live site

With SQLite the whole database is one file, so the import runs **on the laptop** and the result is
uploaded. The server never needs MariaDB or the old code.

**Staging (now, with the 7 Dec dump):**
1. Run export + import locally. Review the dry-run report, then the real import, then
   `npm run old-site:stories` (full success-story texts and decks).
2. Review in the local admin: products, specs, images, Arabic pages.
3. Deploy staging, then upload `data/chargeplus.db` as `~/chargeplus-data/staging.db` and the media
   folder to `~/chargeplus-media/staging` (app stopped while the file is swapped).

**Launch day (production):**
1. **Freeze** edits on the old admin.
2. Take a **fresh dump** from the old site's phpMyAdmin and download its `public/uploads` folder
   (products or prices may have changed since 7 Dec).
3. Download the current staging database with the backup script, so edits made in the new admin
   are kept, then run the import on that copy with the fresh dump.
4. Upload as the production database and media, start the app, and run the redirect check against
   the live domain.
5. Switch the domain, then move the old Laravel site to `old.chargepluscs.com` (password-protected,
   30 days).
6. Submit the sitemap to Google Search Console and Bing, and watch the 404 report for 4 weeks
   (`../NEW_WEBSITE_PLAN.md` §9).

## 5. Decisions

| # | Question | Decision (2026-12-15) |
|---|---|---|
| D1 | Condition | Laptops **used**, cameras and recorders **new** |
| D2 | Prices | Import as **0** ("Ask for price"); real prices are entered in the admin after deploying |
| D3 | SFA success story | Import as a **draft** case study; add Arabic, a summary and results, then publish |
| D4 | Which cameras | **All** models on the old site (all 187 products) |
| D5 | Description text | Reuse the old text, but **rework it into the new product layout**: specs into the category's spec fields, a short summary, a cleaned description. All links to alsahaba.com.eg removed |
| D6 | Alt and meta texts | Every imported image gets EN/AR **alt text**, and every imported product, post and case study gets EN/AR **meta title and description**, built from the product data. Only empty fields are filled |
| D7 | Logo, icon, favicon | **Not changed.** The import writes no brand files or Site Settings and imports no images from the old settings, footer, slider, partner or about tables |

For D5, cameras and recorders get spec values from their text and model names: resolution (MP),
night-vision range (m), lens (mm), form (turret / bullet / dome), recorder channels. Values that
can't be read reliably are left empty and listed in the dry-run report for a manual fix, never guessed.

## 6. Effort

Roughly 2 days: export + parser + import with dry-run (1 day), alt and meta texts (0.25 day),
redirects + tests (0.5 day), review fixes (0.5 day). Launch-day rerun: about 1 hour.
