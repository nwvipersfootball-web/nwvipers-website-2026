import Image from "@11ty/eleventy-img";
import path from "node:path";
import fs from "fs";
import { HtmlBasePlugin } from "@11ty/eleventy";
import { feedPlugin } from "@11ty/eleventy-plugin-rss";
import { isPublished } from "./lib/publish.js";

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

export default function (eleventyConfig) {
    // The style guide (a type-scale preview) is only for working on the site: the local server
    // serves it at /styleguide/, and builds for publishing leave it out.
    if (process.env.ELEVENTY_RUN_MODE !== "serve") eleventyConfig.ignores.add("_src/content/misc/styleguide.md");

    // Configure Eleventy
    eleventyConfig.addPlugin(HtmlBasePlugin);
    // Published news: match reports with `report: true`, and articles not marked `draft: true`.
    eleventyConfig.addCollection("newsPublished", (api) =>
        api.getFilteredByTag("news").filter((item) => isPublished(item.data)));

    eleventyConfig.addCollection("newsFeed", (api) => {
        const now = new Date();
        return api.getFilteredByTag("news")
            .filter((item) => isPublished(item.data) && item.date <= now)
            .sort((a, b) => b.date - a.date);
    });

    eleventyConfig.addPlugin(feedPlugin, {
        type: "atom",
        outputPath: "/news/feed.xml",
        collection: {
            name: "newsFeed",
            limit: 20,
        },
        metadata: {
            language: "en",
            title: "Northwest Vipers News",
            subtitle: "News, match reports and updates from the Northwest Vipers American Football Club",
            base: "https://www.northwestvipers.com/",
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
    eleventyConfig.addPassthroughCopy("_src/assets");
    eleventyConfig.addPassthroughCopy("_src/js");
    eleventyConfig.addPassthroughCopy("_src/css");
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

    // News tile image: the article's own image if the file exists; otherwise the first picture in the
    // match's image folder; otherwise a photo of the squad (picked from the URL so tiles don't all match).
    eleventyConfig.addFilter("newsImage", function (image, squad, url) {
        const root = path.join(process.cwd(), "_src");
        const pics = (dir) => fs.existsSync(path.join(root, dir))
            ? fs.readdirSync(path.join(root, dir)).filter(f => /\.(jpe?g|png|webp|avif)$/i.test(f)).sort()
            : [];
        const own = image ? "/assets/images/news/" + String(image).replace(/^\//, "") : "";
        if (own && fs.existsSync(path.join(root, own))) return own;
        const m = String(url || "").match(/\/news\/match\/([a-z-]+)\/([^/]+)\//);
        const dir = own ? path.posix.dirname(own) : m ? `/assets/images/news/match/${m[1]}/${m[2]}` : "";
        const inDir = dir ? pics(dir) : [];
        if (inDir.length) return dir + "/" + inDir[0];
        const sq = pics(`/assets/images/squads/${squad}`);
        if (sq.length) {
            const n = [...String(url)].reduce((a, c) => a + c.charCodeAt(0), 0);
            return `/assets/images/squads/${squad}/${sq[n % sq.length]}`;
        }
        return own;
    });

    eleventyConfig.addFilter("imageList", function (dirPath) {
        let pathPrefix = "";
        const prefixArgIdx = process.argv.findIndex(arg => arg.startsWith("--pathprefix"));
        if (prefixArgIdx > -1) {
            const arg = process.argv[prefixArgIdx];
            pathPrefix = arg.includes("=") ? arg.split("=")[1] : process.argv[prefixArgIdx + 1];
            if (!pathPrefix.startsWith("/")) pathPrefix = "/" + pathPrefix;
            if (!pathPrefix.endsWith("/")) pathPrefix += "/";
        }

        const fullPath = path.join(process.cwd(), "_src", dirPath);
        if (!fs.existsSync(fullPath)) return "[]";
        const files = fs.readdirSync(fullPath).filter(file => /\.(jpe?g|png|webp|avif)$/i.test(file));
        const urls = files.map(file => {
            let url = path.join(dirPath, file).replace(/\\/g, '/');
            if (pathPrefix) {
                url = pathPrefix + url.replace(/^\//, '');
            }
            return url;
        });
        return JSON.stringify(urls);
    });

    eleventyConfig.addAsyncShortcode("section_gallery", async function (srcDir) {
        if (!srcDir) return ""; // unpublished pages have no URL
        let baseOutputDir = "_site";
        const outputArgIdx = process.argv.findIndex(arg => arg.startsWith("--output"));
        if (outputArgIdx > -1) {
            const arg = process.argv[outputArgIdx];
            baseOutputDir = arg.includes("=") ? arg.split("=")[1] : process.argv[outputArgIdx + 1];
        }

        const tempDir = srcDir.split("/").filter((item) => item !== "content").join("/");
        const galleryDir = "/assets/images" + tempDir;
        const fullPath = path.join(process.cwd(), "/_src" + galleryDir);

        // 1. Check if directory exists
        if (!fs.existsSync(fullPath)) {
            // TODO: Used for debugging - remove before deployment
            // console.warn(`[Gallery Shortcode] Directory not found: ${fullPath}`);
            return ``;
        }

        // 2. Filter for images
        const files = fs.readdirSync(fullPath).filter(file =>
            /\.(jpe?g|png|webp|avif)$/i.test(file)
        );

        // 3. Handle empty directories
        if (files.length === 0) {
            // TODO: Used for debugging - remove before deployment
            // console.warn(`[Gallery Shortcode] No images found in: ${fullPath}`);
            return ``;
        }

        let html = '<section class="gallery"><div class="content--wrap"><div class="gallery__grid">';

        for (const [i, file] of files.entries()) {
            const filePath = path.join(fullPath, file);

            let metadata = await Image(filePath, {
                widths: [600, 1200],
                formats: ["webp", "jpeg"],
                outputDir: `./${baseOutputDir.replace(/^\.\//, '')}${galleryDir}`,
                urlPath: galleryDir
            });

            const thumb = metadata.webp[0];
            const large = metadata.jpeg[metadata.jpeg.length - 1];

            html += `
        <a class="flourish--link gallery__item open-lightbox" href="${large.url}" data-full="${large.url}">
          <img src="${thumb.url}" 
               alt="Photo ${i + 1} of ${files.length}" 
               width="${thumb.width}" 
               height="${thumb.height}" 
               style="object-fit: cover;"
               loading="lazy">
        </a>`;
        }

        html += '</div></div></section>';
        return html;
    });

    // Create a version string based on the current date/time
    eleventyConfig.addShortcode("version", () => {
        return `v=${Date.now()}`;
    });
};
