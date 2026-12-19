// Resized copies of the site's photos. The originals in _src/assets/images are full-size PNGs
// (often 2–3.5 MB), so pages use smaller WebP copies made at build time, written to <output>/img/.
// The photo viewer still opens the original.
import Image from "@11ty/eleventy-img";
import path from "node:path";
import fs from "node:fs";

const PHOTO = /^\/assets\/images\/.+\.(png|jpe?g)$/i;

// Widths offered to the browser in srcset; it picks one that fits the screen.
export const SRCSET_WIDTHS = [400, 800, 1600];

// The copy used wherever a whole photo is shown on its own (the photo viewer, the RSS feed).
export const FULL_WIDTH = 1600;

// Folders whose photos are only published as resized copies; the originals stay in the repo.
export const RESIZED_ONLY = ["news", "squads", "hero"];

export function isPhoto(src) {
    return PHOTO.test(String(src || "")) && fs.existsSync(path.join("_src", src));
}

// WebP copies of one photo at the given widths (never wider than the original).
// Returns [{ url, width }] smallest first, or [] if src isn't one of our photos.
export async function resize(src, widths, outputDir) {
    if (!isPhoto(src)) return [];
    const meta = await Image(path.join("_src", src), {
        widths: [...widths],
        formats: ["webp"],
        outputDir: path.join(outputDir, "img"),
        urlPath: "/img/",
        sharpWebpOptions: { quality: 78 },
    });
    return meta.webp.map((m) => ({ url: m.url, width: m.width }));
}

// Rewrites <img src="/assets/images/…"> photo tags in a page to a resized src plus a srcset.
// Images that already have a srcset (the galleries) or aren't our photos (logos, crests) are left alone.
export async function resizeImgTags(html, outputDir) {
    const tags = [...html.matchAll(/<img\b[^>]*>/gi)].map((m) => m[0]);
    let out = html;
    for (const tag of new Set(tags)) {
        if (/\ssrcset=/i.test(tag)) continue;
        const src = (tag.match(/\ssrc="([^"]+)"/i) || [])[1];
        if (!isPhoto(src)) continue;
        const sizes = await resize(src, SRCSET_WIDTHS, outputDir);
        if (!sizes.length) continue;
        const mid = sizes.find((s) => s.width >= 800) || sizes[sizes.length - 1];
        const srcset = sizes.map((s) => `${s.url} ${s.width}w`).join(", ");
        let next = tag.replace(/\ssrc="[^"]+"/i, ` src="${mid.url}" srcset="${srcset}"`);
        if (!/\ssizes=/i.test(next)) {
            // Lazy images can let the browser work out the size from the layout ("auto");
            // the rest fall back to a reading-column guess.
            const lazy = /\sloading="lazy"/i.test(next);
            next = next.replace(/^<img/i, `<img sizes="${lazy ? "auto, " : ""}(min-width: 1100px) 46rem, 100vw"`);
        }
        out = out.split(tag).join(next);
    }
    return out;
}

// Points any other reference to an original photo in the RESIZED_ONLY folders (the photo viewer's
// links, images in the RSS feed) at its FULL_WIDTH copy. Matches site-relative paths, with or without the site's address in
// front. Run after resizeImgTags.
export async function replacePhotoLinks(text, outputDir) {
    const folders = RESIZED_ONLY.join("|");
    const pattern = new RegExp(`/assets/images/(?:${folders})/[^"'()\\s&<>]+\\.(?:png|jpe?g)`, "gi");
    const refs = new Set(text.match(pattern) || []);
    let out = text;
    for (const src of refs) {
        const [copy] = await resize(src, [FULL_WIDTH], outputDir);
        if (copy) out = out.split(src).join(copy.url);
    }
    return out;
}
