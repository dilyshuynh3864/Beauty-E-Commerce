
// Make profile cards clickable on desktop only (viewport > 480px)
(function () {
function activateProfileLinks() {
    document.querySelectorAll('.profile-link[data-href]').forEach((el) => {
    // remove previous handlers if any
    el.onclick = null;
    el.onkeydown = null;
    if (window.innerWidth > 480) {
        el.addEventListener('click', function () {
        window.location.href = el.dataset.href;
        });
        el.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
            window.location.href = el.dataset.href;
        }
        });
    }
    });
}

// activate on load
activateProfileLinks();
// re-activate on resize (debounced)
let t;
window.addEventListener('resize', function () {
    clearTimeout(t);
    t = setTimeout(activateProfileLinks, 150);
});
})();
