// Whether a news item goes on the site. A match is always a fixture (it stays on the schedule), but
// its report page only goes live with `report: true`. Articles are live unless `draft: true`.
export function isPublished(data) {
    const tags = data.tags || [];
    return tags.includes("match") ? data.report === true : data.draft !== true;
}
