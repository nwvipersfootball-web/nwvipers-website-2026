import { isPublished } from "../../../lib/publish.js";

// Unpublished match reports and draft articles get no page. Matches still feed the schedule
// through collections.match. Published ones keep Eleventy's usual URL: the file's path under _src
// (built from inputPath, because page.filePathStem drops the date from names like 2026-05-17-01).
export default {
    eleventyComputed: {
        permalink: (data) => {
            // Only stories (tagged news); other pages here, like the News landing page, keep their own
            if (!(data.tags || []).includes("news")) return data.permalink;
            if (!isPublished(data)) return false;
            const stem = data.page.inputPath.replace(/^\.?\/?_src/, "").replace(/\.[^/.]+$/, "");
            return `${stem}/`;
        },
    },
};
