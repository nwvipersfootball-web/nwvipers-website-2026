import Image from "@11ty/eleventy-img";
import path from "node:path";
import fs from "fs";
import { HtmlBasePlugin } from "@11ty/eleventy";
import { feedPlugin } from "@11ty/eleventy-plugin-rss";

export default function (eleventyConfig) {
    // Configure Eleventy
    eleventyConfig.addPlugin(HtmlBasePlugin);
    eleventyConfig.addCollection("newsFeed", (api) => {
        const now = new Date();
        return api.getFilteredByTag("news")
            .filter((item) => item.date <= now)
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

        for (const file of files) {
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
        <a class="flourish--link gallery__item open-lightbox" data-full="${large.url}">
          <img src="${thumb.url}" 
               alt="Photo from ${srcDir}" 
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
