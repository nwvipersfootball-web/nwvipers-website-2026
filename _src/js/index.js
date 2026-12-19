// Photo viewer: opens a gallery photo in the #lightbox dialog. Previous / next buttons, the arrow keys
// (Home / End for first / last) and swiping step through the other photos in the same gallery, wrapping
// round at the ends. Escape or the backdrop closes it.
const lightbox = document.querySelector('#lightbox');
const lightboxImg = document.querySelector('#lightbox-img');
const lightboxPrev = lightbox.querySelector('.lightbox__nav--prev');
const lightboxNext = lightbox.querySelector('.lightbox__nav--next');
const lightboxCount = lightbox.querySelector('.lightbox__count');
let lightboxGroup = [];
let lightboxIndex = 0;

function showPhoto(i) {
    const n = lightboxGroup.length;
    lightboxIndex = (i + n) % n;
    const link = lightboxGroup[lightboxIndex];
    lightboxImg.src = link.dataset.full || link.href;
    lightboxImg.alt = link.querySelector('img')?.alt || '';
    lightboxCount.textContent = `${lightboxIndex + 1} / ${n}`;
    // Load the neighbours now so stepping feels instant
    [lightboxIndex - 1, lightboxIndex + 1].forEach(j => {
        const next = lightboxGroup[(j + n) % n];
        if (next) new Image().src = next.dataset.full || next.href;
    });
}

document.querySelectorAll('.open-lightbox').forEach(link => {
    link.addEventListener('click', (e) => {
        e.preventDefault();
        const scope = link.closest('.gallery__grid') || document;
        lightboxGroup = [...scope.querySelectorAll('.open-lightbox')];
        const single = lightboxGroup.length < 2;
        lightboxPrev.hidden = single;
        lightboxNext.hidden = single;
        lightboxCount.hidden = single;
        showPhoto(lightboxGroup.indexOf(link));
        lightbox.showModal();
    });
});

lightboxPrev.addEventListener('click', () => showPhoto(lightboxIndex - 1));
lightboxNext.addEventListener('click', () => showPhoto(lightboxIndex + 1));

lightbox.addEventListener('keydown', (e) => {
    if (lightboxGroup.length < 2) return;
    const step = { ArrowLeft: lightboxIndex - 1, ArrowRight: lightboxIndex + 1, Home: 0, End: lightboxGroup.length - 1 }[e.key];
    if (step === undefined) return;
    e.preventDefault();
    showPhoto(step);
});

// Swipe left / right on touch screens
let touchX = null;
lightbox.addEventListener('touchstart', (e) => { touchX = e.touches[0].clientX; }, { passive: true });
lightbox.addEventListener('touchend', (e) => {
    if (touchX === null || lightboxGroup.length < 2) return;
    const dx = e.changedTouches[0].clientX - touchX;
    touchX = null;
    if (Math.abs(dx) > 50) showPhoto(lightboxIndex + (dx < 0 ? 1 : -1));
});

// Close when clicking the backdrop (outside the photo)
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
