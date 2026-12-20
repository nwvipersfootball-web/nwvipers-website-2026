import { isPublished } from "../../../lib/publish.js";

// Unpublished match reports and articles get no page. Matches still feed the schedule
// through collections.match. Published ones keep Eleventy's usual URL: the file's path under _src
// (built from inputPath, because page.filePathStem drops the date from names like 2026-05-17-01).
export default {
    eleventyComputed: {
        // An article about one squad (one squad picked in its form) is that squad's story: its badge
        // on news tiles and its stock photo. Several squads, or none, makes it club-wide.
        squad: (data) => {
            if (data.squad != null && data.squad !== "") return data.squad; // set by hand, e.g. false for club news
            const squads = (data.tags || []).filter((t) => (data.squads?.list || []).includes(t));
            return squads.length === 1 ? squads[0] : data.squad;
        },
        permalink: (data) => {
            // Only stories (tagged news); other pages here, like the News landing page, keep their own
            if (!(data.tags || []).includes("news")) return data.permalink;
            if (!isPublished(data)) return false;
            const stem = data.page.inputPath.replace(/^\.?\/?_src/, "").replace(/\.[^/.]+$/, "");
            return `${stem}/`;
        },
    },
};
