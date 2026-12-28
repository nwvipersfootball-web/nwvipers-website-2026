# Northwest Vipers - 2026.02

This is the 2026.02 iteration of the Northwest Vipers website.

## Getting Started

Made with:

- [11ty](https://www.11ty.dev/)

### Development

```bash
npm install
npm run dev:11ty
```

### Production

```bash
npm run build:11ty
```

# Maintenance
The site uses a static site generator called 11ty. Content is written in [Markdown](https://www.markdownguide.org/basic-syntax/) and stored in the `_src/content` directory. The site is automatically deployed via [GitHub Actions](https://docs.github.com/en/actions) whenever `main` changes.

## Editing with Pages CMS
Match reports, news articles and sponsors can be added and edited with forms in [Pages CMS](https://app.pagescms.org)
instead of editing files. Its settings are in `.pages.yml` (the forms, their dropdowns and where photos go).
Saving in Pages CMS commits to GitHub, which rebuilds the site in about 3 minutes.

- Editors are invited by email from Pages CMS (Collaborators) and don't need a GitHub account
- Photos uploaded there go in `_src/assets/images/news/` (the photo library covers all of `_src/assets/images`,
  so the squad photos in `squads/` can be picked as stock photos); a report's gallery is the list of photos picked in its form
- Both forms have a **Published** switch, off for new entries: it sets `report` on match reports and `published` on articles
- A story without a lead photo uses a photo of its squad (any squad for club-wide news) on its news tile
- New opponents: add the club to `_src/_data/afiClubs.json` (and its logo) and to the opponent list in `.pages.yml`
- Uploads get web-safe names (`rename: safe` in `.pages.yml`): no spaces or brackets. The guide asks
  editors to make one folder per game named with the date and opponent (e.g. `2026-08-15-gators`) and
  to pick the gallery photos in the form; the folder-name gallery fallback only applies to older reports
- A report's file name, and so its web address, comes from the date when it's first saved. Changing the
  date later doesn't rename it. To fix one: rename the file (`git mv`) and add the old and new addresses
  to `_src/content/misc/redirects.11ty.js`, which leaves a page at the old address that forwards to
  the new one. Anyone with that entry open in Pages CMS must reopen it before saving again
- Settings every report shares (layout, tags, default subtitle) are in the `*.11tydata.json` files in the
  news folders, so the files and forms only hold what changes
- **Sponsors** is one list (`_src/_data/sponsors.json`), shown in that order in the sponsors strip on every page.
  New sponsors get an uploaded logo (in `_src/assets/images/sponsor/`), shown whole on the dark tile, or
  cropped to fill it with "Logo fills the tile"; with no logo the tile shows the name. The original sponsors
  use hand-made SVGs (`svg`, a hidden field naming the file in `_src/_includes/sponsor-logos/`, coloured in
  `css/patterns/sponsors.css`); the form leaves those alone. Removing a sponsor from the list leaves its files

## Adding a Match
Match reports are stored in the `_src/content/news/match/[squad]/` directory. They are named in the format `YYYY-MM-DD.md`. In the case of multiple matches on the same day use `YYYY-MM-DD-1.md`, `YYYY-MM-DD-2.md`, etc. The content of the file is as follows:

```markdown
---
title: "Vipers vs. OPPONENT"
subtitle: "Game Week 4"        # optional: "Match Report" if left out
opponent: "OPPONENT-ID"
squad: "SQUAD-ID"
type: "[league|tournament|friendly]"
home: true/false
location: "VENUE"
date: 2026-09-06
time: 14:00
report: false
result: W/L/D
score: 21-14
record: "5-2"
image: "/match/[SQUAD-ID]/YYYY-MM-DD/YYYY-MM-DD-01.png"
imageAlt: "Vipers in action"   # optional
gallery:                       # optional: without it, every photo in the match's folder
  - "/assets/images/news/photo-2.jpg"
---

# [Headline]

## Opening Overview

## First Half Summary

## Second Half Summary

## Key Performers

## Closing & Next Fixture
```

The page builds a scoreboard from the front matter: both crests, the score (Vipers first), the result, the
`subtitle`, home or away, the `location` and the season `record` (after this game). There's no need for a
snapshot table. The `# [Headline]` line is shown under the scoreboard (leave it as `[Headline]` to hide it),
and the `image` photo is added under it as the lead image, cropped to 3:2. Section headings with nothing under them are hidden.

### Publishing the report
`report` controls whether the match report goes on the site. Leave it `false` when you add the fixture:
the game shows on the schedule (and, once played, its score), but there's no "Match report" link, no
report page and no entry in the News list or RSS feed. Set it to `true` once the write-up and photos are
ready, and the report goes live with the next deploy.

News articles work the same way with `published`: they only go on the site with `published: true`.
A story shows in the News lists and the feed from its date (today included). The site rebuilds every
morning (about 5–6am UK time) as well as on every change, so a story dated in the future appears on
its date without anyone saving. GitHub pauses that daily rebuild after 60 days with no activity in the
repo and emails the account owner; turn it back on from the repo's Actions tab.

### Match Photos
Photos for the match should be stored in the `_src/assets/images/news/match/[squad]/YYYY-MM-DD/` directory. They should be named in the format `YYYY-MM-DD-01.png`, `YYYY-MM-DD-02.png`, etc. Photos can be any size (PNG or JPEG): see [Photo sizes](#photo-sizes).

The image path in the match report will be used as the thumbnail image for the match report on the news page.

## Adding a News Article
All news articles should be added to the `_src/content/news/article/` directory. They should be named in the format `YYYY-MM-DD.md`. The content of the file is as follows:

```markdown
---
published: true
title: "[HEADLINE]"
subtitle: "[SUBTITLE]"
tags:
- "[SQUAD-ID]"
- "[SQUAD-ID]"
image: /article/path/to/image.jpg
imageAlt: "[What the photo shows]"
date: [Publication Date]
---

# Article Headline

Each line is treated as a paragraph. Be sure to add line breaks between paragraphs.

- Use bullet points for lists.
**Bold text**
*Italic text*
[Link Text](URL)
```

### Article Images
Photos for articles should be stored in the `_src/assets/images/news/article/` directory. They should be named in the format `YYYY-MM-DD.jpg`, `YYYY-MM-DD-01.jpg`, etc. Photos can be any size (PNG or JPEG): see [Photo sizes](#photo-sizes).

## Photo sizes
Add photos at whatever size they come off the camera or phone; there's no need to resize them first.
When the site builds, it makes smaller WebP copies and publishes only those:

- News tiles, lead images, squad cards and banners get copies 400–1600px wide, and each browser picks
  the one that fits its screen.
- Match galleries get a 600px thumbnail and a 1600px copy for the photo viewer.
- The photo viewer and the RSS feed use 1600px copies.

The originals in `_src/assets/images/news/`, `squads/` and `hero/` stay in the repo but aren't
published. The code is in `lib/photos.js` and the `section_gallery` shortcode in `eleventy.config.js`.

## Phone app (installable site)

The site can be added to a phone's home screen and opens like an app. Pages someone has already
visited still open without a signal; anything else shows the offline page (`/offline/`).

- `_src/pwa/` is copied to the site root: `manifest.webmanifest` (name, colours, icons, shortcuts),
  `sw.js` (the service worker that saves pages and files) and the app icons
- Nothing to do when adding content: new pages are saved on phones as people visit them
- After a big redesign, change `VERSION` at the top of `sw.js` to clear every phone's saved copies
