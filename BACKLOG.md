# Backlog

Work still to do on the Northwest Vipers site. Newest requests first within each section.
Tick items off (`- [x]`) or delete them when they're done.

## Committee requests

### 1. Hide match reports until they're ready
**From:** committee feedback, December 2026

> Is there a way that match reports won't be uploaded to the website unless we define them to be
> displayed? If a match report isn't updated the day after a game, can it not be displayed until
> we set it up to be viewed?

Today each match file is both the fixture and the report. Once the date passes, the site links a
"Match report" from the Fixtures page and lists it in News, even when nothing has been written.

- [x] Add a `report: true/false` switch to match files, off by default
  - Off: the game still shows on the schedule (date, opponent, score), with no report link, no News
    entry and no report page
  - On: the full report goes live (scoreboard, photos, gallery) and appears in News
- [x] Same idea for news articles: only `published: true` ones go on the site (was `draft: true`)
- [x] Switched on for the 29 reports with a write-up or a full photo gallery; off for the 17
      without (all Mixed Flag 2026, 4 Women's Flag, 3 Youth Kitted)
- [x] Update the "Adding a Match" section of the README

Do this first: it doesn't depend on the editor below, and the editor's form will include the switch.

### 2. An easier way to add match reports and articles
**From:** committee feedback, December 2026

> Is there an easier way to update match reports/articles on the site rather than having to edit
> the code? For example, I upload a match report and images and it will do it automatically?
> Thinking of maintenance for people not familiar with GitHub.

Plan: a content editor that saves to GitHub; the site rebuilds itself in about 3 minutes.

- [x] Site ready for an editor: lead photo comes from the `image` setting (no template code in the
      text), shared settings moved to folder data files, gallery can be a list of photos
- [x] `.pages.yml` with the match report and news article forms, both with a Published switch
- [x] Pages CMS installed on the club repo (club GitHub account, Continue with Google)
- [x] Tried end to end on a test branch, then merged (20 December 2026)
- [x] Committee guide: "Updating the Vipers website" (Claude doc, sent to testers)
- [x] Editors invited by email from Pages CMS; no GitHub account needed
- [ ] Testers' feedback: adjust the forms or the guide
- [ ] Demo to the committee

Alternatives if Pages CMS doesn't suit: Sveltia CMS or Decap CMS (hosted on the site, needs a small
Cloudflare sign-in service), or TinaCMS / CloudCannon (email logins, mostly paid).

### 3. The site and the club's social media
**From:** December 2026: the club posts often on social media, including in-game updates and scores.

- Instagram strip on the home page: built, then dropped for now. Behold's free feed only refreshes
  daily, so in-game posts and scores would be stale. The work is in `git stash` ("Instagram strip").
- [ ] Post new site stories to social media automatically from `/news/feed.xml` with a feed-to-social
      tool (dlvr.it, Zapier, Make, IFTTT or Buffer): best on Facebook (link preview); on Instagram as a
      photo and caption only. Set up in the tool with the club's accounts; no site changes
- [ ] Maybe: show an in-progress score on the schedule, updated from Pages CMS during the game

## Site fixes

- [ ] RSS feed listed the 20 *oldest* stories (fixed on `cms-poc`; publish with it or on its own)

- [x] Change `url` in `_src/_data/site.json` from `https://www.northwestvipers.com` to
      `https://northwestvipers.com` (the `www` address fails with a certificate error; the RSS feed
      and canonical links use this setting)
- [ ] DNS: change the `www` CNAME from `northwestvipers.com` to `nwvipersfootball-web.github.io`, so
      GitHub adds `www` to the certificate (`https://www.northwestvipers.com` gives a certificate
      error until then; `http://www` already redirects). The domain and its DNS are with
      **WordPress.com** (Automattic): sign in with the account that owns the domain, then
      Upgrades → Domains → northwestvipers.com → DNS records → Manage. Leave the four A records alone.
- [ ] Domain renewal: registration expires **29 July 2027**. Check auto-renew is on and the payment
      card on the WordPress.com account is still valid
- [x] GitHub Pages settings: turn on **Enforce HTTPS**
- [x] Update GitHub Actions to versions that run on Node 24 (deploy logs warn Node 20 is deprecated)
- [x] Commit and publish the softer body text on content pages

- [x] Publish resized photos only (pages about 90% lighter; deploys 609 MB -> 85 MB); photo viewer
      uses 1600px copies; Paolo's Pizzas logo shrunk from 1 MB to 167 KB
- [x] Remove the disabled FTP workflow, old build script and `blank.txt` placeholders

## Content to confirm

- [ ] Training times for Women's Flag and Mixed Flag: not known yet, leave as "To be confirmed"
- [x] Kitted quarters: 12 minutes for senior games, confirmed in the AFI By-Laws (v4.0, Feb 2026, section 3 E.4). Youth games are two 20-minute halves with a running clock (section 3 I.5)
- [x] "Our coaches teach safe tackling and blocking technique from day one": confirmed
- [x] Empty 2026 match reports are now hidden (raised by the committee). To show one, write it up and
      set `report: true`. Mixed Flag 5 and 12 Sep and Youth Kitted 23 Aug and 6 Sep also have no score
- [x] Youth Kitted: the club lends kit to youth players (added back to the squad page)

- [x] Phone app: the site can be added to the home screen (Vipers icon, opens full screen) and
      pages already visited open without a signal. Files in `_src/pwa/`; offline page `/offline/`
- [x] CSS and JS links share one version number per build, so browsers stop re-downloading the
      stylesheet on every page

## Later

- [ ] Phone notifications without the Supporters Club, for anyone who taps "Get notifications"
      (no account needed):
  - **Game day:** the evening before home games
  - **New articles:** when a news article goes live (they're rare, so it won't be noisy)
  - How: GitHub Pages can't send notifications by itself. Something has to store who signed up and
    send them: a small free **Cloudflare Worker** (the Supporters Club app's reminder code can be
    reused) or a hosted service such as **OneSignal** (free tier, adds their script to the site)
  - New articles: the Worker checks `/news/feed.xml` every few minutes and notifies once per new
    entry. Only published items are in the feed, so drafts and hidden match reports never trigger
    one, and nothing extra is needed when publishing. The notification opens the article
  - The site's service worker (`_src/pwa/sw.js`) needs the `push` and `notificationclick` handlers
    (copy them from the `supporters-club` branch), plus the sign-up button (Fixtures and News pages)
  - iPhones only get notifications once the site is added to the home screen (iOS 16.4+)
  - Decide: home games only or all games; do match reports count as new articles; let people pick
    game reminders, news or both, and which squads?
  - If the Supporters Club goes ahead later, it should use the same notifications rather than its own
- [ ] Gold player names in articles: fill out the rosters in `_src/_data/squads.json`
      (missing players include Ishy Ahmad, Mike Mallon, Aisling Grieve, Joshua Ferris, Jonbrad
      Duncan; Youth and Mixed Flag rosters are empty), then re-enable the `playerMatcher` line in the
      `articleBody` filter in `eleventy.config.js`
- [ ] 2027 fixtures, once AFI publishes them
- [ ] Supporters Club members app (on the `supporters-club` branch), waiting on the committee
      (when it's picked up: `members/src/hero-photos/hero.json` is keyed by original photo URLs,
      which are no longer published, so it can be removed or rebuilt from the resized copies)
- [ ] U17 Next Gen Flag: on hold until further notice
