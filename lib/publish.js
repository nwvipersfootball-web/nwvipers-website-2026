// Whether a news item goes on the site. A match is always a fixture (it stays on the schedule), but
// its report page only goes live with `report: true`. Articles go live with `published: true`.
// Both are the "Published" switch in Pages CMS, off for new entries.
export function isPublished(data) {
    const tags = data.tags || [];
    return tags.includes("match") ? data.report === true : data.published === true;
}
