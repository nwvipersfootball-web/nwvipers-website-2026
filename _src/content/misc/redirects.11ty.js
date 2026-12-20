// Pages that moved: a small page at each old address sends visitors (and search engines) to the new
// one, so links already shared keep working. Add a line here whenever a page's address changes.
const MOVED = [
    // Report files renamed to match their game date (8 August, not 1 August)
    { from: "/content/news/match/mixed-flag/2026-08-01-01/", to: "/content/news/match/mixed-flag/2026-08-08-01/" },
    { from: "/content/news/match/mixed-flag/2026-08-01-02/", to: "/content/news/match/mixed-flag/2026-08-08-02/" },
];

export const data = {
    pagination: { data: "moved", size: 1, alias: "move" },
    moved: MOVED,
    permalink: (data) => data.move.from,
    eleventyExcludeFromCollections: true,
};

export function render({ move }) {
    return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>This page has moved</title>
<meta name="robots" content="noindex">
<link rel="canonical" href="${move.to}">
<meta http-equiv="refresh" content="0; url=${move.to}">
</head>
<body>
<p>This page has moved to <a href="${move.to}">${move.to}</a>.</p>
</body>
</html>
`;
}
