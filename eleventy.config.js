import Image from "@11ty/eleventy-img";
import path from "node:path";
import fs from "fs";
import { HtmlBasePlugin } from "@11ty/eleventy";
import { feedPlugin } from "@11ty/eleventy-plugin-rss";
import { isPublished } from "./lib/publish.js";
import { resize, resizeImgTags, replacePhotoLinks, RESIZED_ONLY } from "./lib/photos.js";

// Wraps roster player names in <span class="article__player">. Matches full names anywhere in the
// text, or a bare surname when it's the whole bold phrase and unique across the rosters.
function playerMatcher(squads) {
    const roster = (squads?.list || []).flatMap((sq) => squads[sq]?.roster || []);
    const full = [...new Set(roster.map((p) => `${p.firstName} ${p.lastName}`.trim().replace(/\s+/g, " ")))];
    const counts = {};
    roster.forEach((p) => (counts[p.lastName.trim()] = (counts[p.lastName.trim()] || 0) + 1));
    const surnames = new Set(Object.keys(counts).filter((s) => counts[s] === 1));
    if (!full.length) return (t) => t;
    // Straight and curly apostrophes are interchangeable; longest names first.
    const esc = (n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/['’]/g, "['’]").replace(/ /g, "\\s+");
    const re = new RegExp(`(?<![\\w'’])(${full.sort((a, b) => b.length - a.length).map(esc).join("|")})(?![\\w'’])`, "g");
    const wrap = (n) => `<span class="article__player">${n}</span>`;
    return (text) => {
        const bare = text.trim().replace(/’/g, "'");
        if ([...surnames].some((s) => s.replace(/’/g, "'") === bare)) return wrap(text);
        return text.replace(re, wrap);
    };
}

// A news photo's site path. Older files store it under /assets/images/news ("/match/…/01.png"); the
// CMS stores the full path ("/assets/images/news/01.jpg"). Both come back as the full path.
function newsPhotoPath(image) {
    const p = String(image || "");
    return p.startsWith("/assets/") ? p : "/assets/images/news/" + p.replace(/^\//, "");
}

export default function (eleventyConfig) {
    // The style guide (a type-scale preview) is only for working on the site: the local server
    // serves it at /styleguide/, and builds for publishing leave it out.
    if (process.env.ELEVENTY_RUN_MODE !== "serve") eleventyConfig.ignores.add("_src/content/misc/styleguide.md");

    // Configure Eleventy
    eleventyConfig.addPlugin(HtmlBasePlugin);
    // Published news: match reports with `report: true`, and articles with `published: true`.
    eleventyConfig.addCollection("newsPublished", (api) =>
        api.getFilteredByTag("news").filter((item) => isPublished(item.data)));

    eleventyConfig.addCollection("newsFeed", (api) => {
        const now = new Date();
        return api.getFilteredByTag("news")
            .filter((item) => isPublished(item.data) && item.date <= now)
            .sort((a, b) => b.date - a.date);
    });

    // The same stories oldest first, for the RSS feed: the feed plugin reverses its collection, so
    // the feed (and its 20-item limit) starts with the newest story.
    eleventyConfig.addCollection("rssItems", (api) => {
        const now = new Date();
        return api.getFilteredByTag("news")
            .filter((item) => isPublished(item.data) && item.date <= now)
            .sort((a, b) => a.date - b.date);
    });

    eleventyConfig.addPlugin(feedPlugin, {
        type: "atom",
        outputPath: "/news/feed.xml",
        collection: {
            name: "rssItems",
            limit: 20,
        },
        metadata: {
            language: "en",
            title: "Northwest Vipers News",
            subtitle: "News, match reports and updates from the Northwest Vipers American Football Club",
            base: "https://northwestvipers.com/",
            author: {
                name: "Northwest Vipers",
                email: "media@northwestvipers.com",
            },
        },
    });
    // Directories
    eleventyConfig.setInputDirectory("_src");
    eleventyConfig.setIncludesDirectory("_includes");
    eleventyConfig.setLayoutsDirectory("_layouts");
    // Original photos in news/, squads/ and hero/ stay in the repo but aren't published: pages use
    // the resized copies made by lib/photos.js and the galleries.
    eleventyConfig.addPassthroughCopy("_src/assets", {
        filter: (file) => !new RegExp(`(^|/)images/(${RESIZED_ONLY.join("|")})/.+\\.(png|jpe?g)$`, "i").test(file.replace(/\\/g, "/")),
    });
    eleventyConfig.addPassthroughCopy("_src/js");
    eleventyConfig.addPassthroughCopy("_src/css");
    // App manifest, service worker and icons live at the site root.
    eleventyConfig.addPassthroughCopy({ "_src/pwa": "/" });
    eleventyConfig.addWatchTarget("_src/css");
    // Template
    eleventyConfig.setLiquidOptions({
        jsTruthy: true,
    });
    eleventyConfig.configureErrorReporting({ allowMissingExtensions: true });
    eleventyConfig.setFrontMatterParsingOptions({
        excerpt: true,
        excerpt_separator: "<!-- excerpt -->",
    });
    // The banner title is the page's one <h1>. Articles also open with "# Headline" in their markdown,
    // so inside page content a plain <h1> becomes <h2 class="page-headline"> (styled the same as before).
    eleventyConfig.addFilter("demoteH1", function (html) {
        return String(html || "").replace(/<h1>([\s\S]*?)<\/h1>/g, '<h2 class="page-headline">$1</h2>');
    });

    // ---- Article pages (news and match reports), see _includes/article.html ----

    // Tidy an article's rendered markdown:
    // - the first "# Headline": dropped if it repeats the page title (or is the "[Headline]" placeholder),
    //   otherwise shown as a headline paragraph under the banner; any later h1 becomes an h2.
    // Lead photo: news files keep only the write-up in their text (easier to edit in the CMS). The
    // `image` front matter (a path under /assets/images/news, or a full /assets/… path) is added back
    // as the first picture, under the "# Headline" if there is one, so the page, the RSS feed and
    // the members app all get it. A file that already has a picture in its text is left alone.
    eleventyConfig.addPreprocessor("leadPhoto", "md", (data, content) => {
        if (!(data.tags || []).includes("news") || !data.image || /!\[[^\]]*\]\(|<img\s/.test(content)) return content;
        const src = newsPhotoPath(data.image);
        const alt = String(data.imageAlt || "Vipers in action").replace(/[\[\]]/g, "");
        const photo = `![${alt}](${encodeURI(src)})`;
        const headline = content.match(/^# .*$/m);
        return headline
            ? content.slice(0, headline.index + headline[0].length) + "\n\n" + photo + "\n" + content.slice(headline.index + headline[0].length)
            : photo + "\n\n" + content;
    });

    eleventyConfig.addFilter("articleBody", function (html, title, squads) {
        const norm = (t) => String(t || "").replace(/<[^>]+>/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "");
        let first = true;
        return String(html || "")
            // An unfilled report has no image: drop the empty photo rather than show a broken one.
            .replace(/<p>\s*<img\s[^>]*src="\/assets\/images\/news\/?"[^>]*>\s*<\/p>/g, "")
            // Parked until the rosters are complete: gold player names via playerMatcher.
            // .replace(/<strong>([\s\S]*?)<\/strong>/g, (m, inner) => `<strong>${playerMatcher(squads)(inner)}</strong>`)
            .replace(/<h1>([\s\S]*?)<\/h1>/g, (m, h) => {
                if (!first) return `<h2 class="page-headline">${h}</h2>`;
                first = false;
                if (/^\s*\[headline\]\s*$/i.test(h) || norm(h) === norm(title)) return "";
                return `<p class="article__headline">${h}</p>`;
            })
            // The first photo is the lead: full column width, cropped to 3:2 (CSS). It opens uncropped in
            // the photo viewer.
            .replace(/<p>\s*(<img\s[^>]*src="([^"]+)"[^>]*>)\s*<\/p>/, (m, img, src) =>
                `<figure class="article__lead"><a class="open-lightbox" href="${src}" data-full="${src}">${img}</a></figure>`);
    });

    // "06-60" -> [6, 60] (Vipers first); null if there's no usable score.
    eleventyConfig.addFilter("scoreParts", function (score) {
        const m = String(score ?? "").match(/(\d+)\s*[-–]\s*(\d+)/);
        return m ? [Number(m[1]), Number(m[2])] : null;
    });

    // The squad an article belongs to: its `squad`, or its one squad tag. Stories tagged with several
    // squads are club-wide ("").
    eleventyConfig.addFilter("articleSquad", function (squad, tags, squadList) {
        if (squad) return squad;
        const own = (tags || []).filter((t) => (squadList || []).includes(t));
        return own.length === 1 ? own[0] : "";
    });

    // Newer and older stories from the same squad (or all news), from the published feed (newest first).
    eleventyConfig.addFilter("squadNeighbours", function (feed, url, squad) {
        const list = (feed || []).filter((i) => !squad || (i.data.tags || []).includes(squad));
        const i = list.findIndex((x) => x.url === url);
        return i < 0 ? {} : { newer: list[i - 1], older: list[i + 1] };
    });

    // The latest n stories other than this one: the same squad's first, then the rest of the news.
    eleventyConfig.addFilter("relatedNews", function (feed, url, squad, n = 3) {
        const others = (feed || []).filter((i) => i.url !== url);
        const same = squad ? others.filter((i) => (i.data.tags || []).includes(squad)) : [];
        return [...same, ...others.filter((i) => !same.includes(i))].slice(0, n);
    });

    // The squad's next fixture (today or later) from the match collection, or undefined.
    eleventyConfig.addFilter("nextFixture", function (matches, squad) {
        const today = new Date().toISOString().slice(0, 10);
        const day = (d) => (d instanceof Date ? d.toISOString().slice(0, 10) : String(d || "").slice(0, 10));
        return (matches || [])
            .filter((i) => i.data.squad === squad && day(i.data.date) >= today)
            .sort((a, b) => day(a.data.date).localeCompare(day(b.data.date)))[0];
    });

    eleventyConfig.addFilter("titleCase", function (value) {
        return value.replace(/\w\S*/g, function (txt) { return txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase(); });
    });

    // A squad's win–loss record for one season, from the results entered (friendlies don't count),
    // e.g. "8–2", or "8–2–1" with draws. "" before its first result.
    eleventyConfig.addFilter("seasonRecord", function (matches, season, squad) {
        const n = { W: 0, L: 0, D: 0 };
        for (const m of matches || []) {
            const d = m.data;
            if (d.squad !== squad || d.type === "friendly" || !n.hasOwnProperty(d.result)) continue;
            if (new Date(d.date).getUTCFullYear() !== Number(season)) continue;
            n[d.result]++;
        }
        if (!n.W && !n.L && !n.D) return "";
        return [n.W, n.L].concat(n.D ? [n.D] : []).join("–");
    });

    // News tile image: the article's own image if the file exists; otherwise the first picture in the
    // match's image folder; otherwise a photo of the squad, or of any squad for club-wide stories
    // (picked from the URL so tiles don't all match).
    eleventyConfig.addFilter("newsImage", function (image, squad, url) {
        const root = path.join(process.cwd(), "_src");
        const pics = (dir) => fs.existsSync(path.join(root, dir))
            ? fs.readdirSync(path.join(root, dir)).filter(f => /\.(jpe?g|png|webp|avif)$/i.test(f)).sort()
            : [];
        const own = image ? newsPhotoPath(image) : "";
        if (own && fs.existsSync(path.join(root, own))) return own;
        const m = String(url || "").match(/\/news\/match\/([a-z-]+)\/([^/]+)\//);
        const dir = own ? path.posix.dirname(own) : m ? `/assets/images/news/match/${m[1]}/${m[2]}` : "";
        const inDir = dir ? pics(dir) : [];
        if (inDir.length) return dir + "/" + inDir[0];
        // Club-wide stories (no squad) pick from every squad's photos
        const squads = squad ? [squad] : fs.readdirSync(path.join(root, "/assets/images/squads")).sort();
        const sq = squads.flatMap((s) => pics(`/assets/images/squads/${s}`).map((f) => `/assets/images/squads/${s}/${f}`));
        if (sq.length) {
            const n = [...String(url)].reduce((a, c) => a + c.charCodeAt(0), 0);
            return sq[n % sq.length];
        }
        return own;
    });

    // A resized WebP copy of a photo, for CSS backgrounds (news tiles and rows), e.g.
    // {{ image | photo: 800 }}. Anything that isn't one of our photos comes back unchanged.
    eleventyConfig.addAsyncFilter("photo", async function (src, width = 800) {
        const [copy] = await resize(src, [width], eleventyConfig.directories.output);
        return copy ? copy.url : src;
    });

    // The banner photos in a folder, as JSON for the hero script: a phone-sized and a full-width copy
    // of each, e.g. [{"s": "/img/…-960w.webp", "l": "/img/…-1920w.webp"}].
    eleventyConfig.addAsyncFilter("heroImages", async function (dirPath) {
        const dir = path.join(process.cwd(), "_src", dirPath);
        if (!fs.existsSync(dir)) return "[]";
        const files = fs.readdirSync(dir).filter((f) => /\.(jpe?g|png)$/i.test(f)).sort();
        const list = [];
        for (const f of files) {
            const sizes = await resize(path.posix.join(dirPath, f), [960, 1920], eleventyConfig.directories.output);
            if (sizes.length) list.push({ s: sizes[0].url, l: sizes[sizes.length - 1].url });
        }
        return JSON.stringify(list);
    });

    // Every page and the RSS feed: <img> photos from /assets/images get resized copies and a srcset,
    // and any other link to an original photo points at a resized copy (see lib/photos.js).
    eleventyConfig.addTransform("photos", async function (content) {
        const out = this.page.outputPath || "";
        if (!/\.(html|xml)$/.test(out)) return content;
        const dir = eleventyConfig.directories.output;
        const html = out.endsWith(".html") ? await resizeImgTags(content, dir) : content;
        return replacePhotoLinks(html, dir);
    });

    // Match photo gallery. Photos come from the `gallery` list in the front matter (chosen in the CMS),
    // led by the `image` photo; older reports without a list use every photo in the folder named after
    // the page (/assets/images/news/match/<squad>/<date>/).
    eleventyConfig.addAsyncShortcode("section_gallery", async function (srcDir, gallery, image) {
        if (!srcDir) return ""; // unpublished pages have no URL
        const root = path.join(process.cwd(), "_src");
        let photos = []; // site paths, e.g. /assets/images/news/match/…/01.jpg
        if (Array.isArray(gallery) && gallery.length) {
            photos = [image, ...gallery].filter(Boolean).map(newsPhotoPath);
            photos = [...new Set(photos)].filter((p) => fs.existsSync(path.join(root, p)));
        } else {
            const galleryDir = "/assets/images" + srcDir.split("/").filter((item) => item !== "content").join("/");
            const fullPath = path.join(root, galleryDir);
            if (fs.existsSync(fullPath)) {
                photos = fs.readdirSync(fullPath).filter((file) => /\.(jpe?g|png|webp|avif)$/i.test(file))
                    .map((file) => path.posix.join(galleryDir, file));
            }
        }
        if (photos.length === 0) return "";

        let html = '<section class="gallery"><div class="content--wrap"><div class="gallery__grid">';
        for (const [i, photo] of photos.entries()) {
            // A 600px thumbnail for the grid and a 1600px copy for the photo viewer (same as FULL_WIDTH
            // in lib/photos.js), next to where the original lives. WebP only: every current browser shows it.
            const dir = path.posix.dirname(photo);
            const metadata = await Image(path.join(root, photo), {
                widths: [600, 1600],
                formats: ["webp"],
                outputDir: path.join(eleventyConfig.directories.output, dir),
                urlPath: dir,
                sharpWebpOptions: { quality: 78 },
            });
            const thumb = metadata.webp[0];
            const large = metadata.webp[metadata.webp.length - 1];
            html += `
        <a class="flourish--link gallery__item open-lightbox" href="${large.url}" data-full="${large.url}">
          <img src="${thumb.url}" 
               alt="Photo ${i + 1} of ${photos.length}" 
               width="${thumb.width}" 
               height="${thumb.height}" 
               style="object-fit: cover;"
               loading="lazy">
        </a>`;
        }
        html += '</div></div></section>';
        return html;
    });

    // Version string for the CSS and JS links: one per build, so every page shares the same
    // address (browsers keep one copy) and each publish gets a fresh one.
    const buildVersion = `v=${Date.now()}`;
    eleventyConfig.addShortcode("version", () => buildVersion);
    // True on the dev server (npm run dev:11ty), which leaves the service worker off.
    eleventyConfig.addGlobalData("serving", process.env.ELEVENTY_RUN_MODE === "serve");
};
