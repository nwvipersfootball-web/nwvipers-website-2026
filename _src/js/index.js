const lightbox = document.querySelector('#lightbox');
const lightboxImg = document.querySelector('#lightbox-img');

document.querySelectorAll('.open-lightbox').forEach(link => {
    link.addEventListener('click', () => {
        // 1. Set the source to the high-res image
        lightboxImg.src = link.dataset.full;
        lightboxImg.alt = link.alt;

        // 2. Open the dialog
        lightbox.showModal();
    });
});

// Close when clicking the backdrop (outside the image)
lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) lightbox.close();
});
// Keep --site-header-h in step with the sticky site header (it wraps to two lines on narrow screens),
// so sticky bars like the news squad filter sit just below it.
const siteHeader = document.querySelector('.site--header');
if (siteHeader && 'ResizeObserver' in window) {
    new ResizeObserver(() => {
        // On phones the header scrolls away (it isn't sticky), so sticky bars go to the very top.
        const sticky = getComputedStyle(siteHeader).position === 'sticky';
        document.documentElement.style.setProperty('--site-header-h', (sticky ? siteHeader.offsetHeight : 0) + 'px');
    }).observe(siteHeader);
}
