// Proposal flow (single-page screens)
// New multi-screen proposal flow logic
const screens = Array.from(document.querySelectorAll('.screen'));
const progressBar = document.getElementById('progressBar');

const yesBtn = document.getElementById('yesBtn');
const noBtn = document.getElementById('noBtn');
const seeGiftsBtn = document.getElementById('seeGiftsBtn');
const openGallery = document.getElementById('openGallery');
const openHeart = document.getElementById('openHeart');
const openStory = document.getElementById('openStory');

const heartsLayer = document.getElementById('fallingHearts');

const memoriesVideo = document.querySelector('[data-screen="gallery"] .memories-video');

const landingGifWraps = Array.from(document.querySelectorAll('[data-screen="landing"] [data-landing-gif]'));

if (!yesBtn || !noBtn) {
    console.error('[ProposalFlow] YES/NO buttons not found. Check index.html ids yesBtn/noBtn.');
} else {
    console.log('[ProposalFlow] Buttons found, wiring events.');
}

function setLandingGif(step) {
    if (!landingGifWraps.length) return;
    const key = String(Math.max(0, Math.min(3, step)));
    landingGifWraps.forEach(w => w.classList.remove('active'));
    const el = landingGifWraps.find(w => w.getAttribute('data-landing-gif') === key) || landingGifWraps[0];
    el.classList.add('active');
}

const SCREEN_ORDER = ['landing', 'happy', 'gifts', 'gallery', 'heart', 'story'];
const historyStack = [];
let currentScreen = 'landing';

let noClicks = 0;
const MAX_NO_CLICKS = 3;
const YES_SCALES = [1, 1.35, 1.8, 1.8];

function getScreenEl(name) {
    return screens.find(s => s.dataset.screen === name);
}

function setProgress(name) {
    const index = Math.max(0, SCREEN_ORDER.indexOf(name));
    const pct = ((index + 1) / SCREEN_ORDER.length) * 100;
    if (progressBar) progressBar.style.height = `${pct}%`;
}

function showScreen(name, { pushHistory = true } = {}) {
    if (!name || name === currentScreen) return;
    const currentEl = getScreenEl(currentScreen);
    const nextEl = getScreenEl(name);
    if (!nextEl) return;

    if (pushHistory) historyStack.push(currentScreen);
    if (currentEl) currentEl.classList.remove('screen-active');
    nextEl.classList.add('screen-active');
    currentScreen = name;
    setProgress(name);

    if (memoriesVideo) {
        if (name === 'gallery') {
            const p = memoriesVideo.play();
            if (p && typeof p.catch === 'function') p.catch(() => {});
        } else {
            memoriesVideo.pause();
        }
    }
}

function back() {
    const prev = historyStack.pop();
    if (!prev) return;
    const currentEl = getScreenEl(currentScreen);
    const prevEl = getScreenEl(prev);
    if (currentEl) currentEl.classList.remove('screen-active');
    if (prevEl) prevEl.classList.add('screen-active');
    currentScreen = prev;
    setProgress(prev);

    if (memoriesVideo) {
        if (prev === 'gallery') {
            const p = memoriesVideo.play();
            if (p && typeof p.catch === 'function') p.catch(() => {});
        } else {
            memoriesVideo.pause();
        }
    }
}

function resetLandingState() {
    noClicks = 0;
    const actions = yesBtn?.parentElement;
    if (actions) actions.classList.remove('yes-dominates');

    if (landingGifWraps.length) {
        landingGifWraps.forEach(w => w.classList.remove('active'));
        const first = landingGifWraps.find(w => w.getAttribute('data-landing-gif') === '0') || landingGifWraps[0];
        first.classList.add('active');
    }

    if (yesBtn) {
        yesBtn.style.transform = 'scale(1)';
        yesBtn.style.width = '120px';
    }
    if (noBtn) {
        noBtn.style.opacity = '1';
        noBtn.style.pointerEvents = 'auto';
        noBtn.style.display = '';
    }
}

function applyYesGrowth() {
    const scale = YES_SCALES[Math.min(noClicks, YES_SCALES.length - 1)];
    yesBtn.style.transform = `scale(${scale})`;

    if (noClicks >= MAX_NO_CLICKS) {
        const actions = yesBtn?.parentElement;
        if (actions) actions.classList.add('yes-dominates');
        // Remove inline width constraint so CSS can make YES fill the whole row.
        yesBtn.style.width = '';
        noBtn.style.opacity = '0';
        noBtn.style.pointerEvents = 'none';
        noBtn.style.display = 'none';
        yesBtn.classList.add('btn-shadow');
    }
}

function getCustomerSlug() {
    const raw = (window.location.pathname || '/').replace(/^\/+/, '').replace(/\/+$/, '');
    if (!raw) return 'default';
    const firstSegment = raw.split('/')[0];
    return firstSegment || 'default';
}

function setCopy(key, value) {
    if (typeof value !== 'string') return;
    const el = document.querySelector(`[data-copy="${key}"]`);
    if (!el) return;
    el.innerHTML = value;
}

function applyCustomerConfig(cfg) {
    if (!cfg || typeof cfg !== 'object') return;

    if (cfg.pageTitle) document.title = cfg.pageTitle;

    if (cfg.copy && typeof cfg.copy === 'object') {
        Object.entries(cfg.copy).forEach(([k, v]) => setCopy(k, v));
    }

    if (cfg.media && typeof cfg.media === 'object') {
        const media = cfg.media;

        if (Array.isArray(media.landingGifs) && media.landingGifs.length) {
            const wraps = Array.from(document.querySelectorAll('[data-screen="landing"] [data-landing-gif]'));
            wraps.forEach((wrap) => {
                const key = Number(wrap.getAttribute('data-landing-gif'));
                const src = media.landingGifs[key];
                if (!src) return;
                const img = wrap.querySelector('img');
                if (img) img.setAttribute('src', src);
            });
        }

        if (typeof media.happyGif === 'string') {
            const el = document.querySelector('.happy-gif');
            if (el) el.setAttribute('src', media.happyGif);
        }

        if (typeof media.memoriesVideo === 'string') {
            const source = document.querySelector('[data-screen="gallery"] .memories-video source');
            if (source) {
                source.setAttribute('src', media.memoriesVideo);
                if (memoriesVideo) memoriesVideo.load();
            }
        }

        if (typeof media.storyVideo === 'string') {
            const source = document.querySelector('[data-screen="story"] .story-video source');
            const storyVideo = document.querySelector('[data-screen="story"] .story-video');
            if (source) {
                source.setAttribute('src', media.storyVideo);
                if (storyVideo) storyVideo.load();
            }
        }
    }
}

async function loadCustomerConfig() {
    const slug = getCustomerSlug();
    const url = `/customers/${encodeURIComponent(slug)}.json`;

    try {
        const res = await fetch(url, { cache: 'no-store' });
        if (!res.ok) return;

        const contentType = res.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) {
            console.warn('[CustomerConfig] Expected JSON but got', contentType, 'from', url);
            return;
        }

        const cfg = await res.json();
        applyCustomerConfig(cfg);
    } catch (_) {
        // ignore
    }
}

document.querySelectorAll('[data-back]').forEach(btn => {
    btn.addEventListener('click', back);
});

if (noBtn && yesBtn) {
    noBtn.addEventListener('click', () => {
        console.log('[ProposalFlow] NO clicked', { noClicks });
        if (noClicks >= MAX_NO_CLICKS) return;
        noClicks += 1;
        setLandingGif(noClicks);
        applyYesGrowth();
    });
}

if (yesBtn) {
    yesBtn.addEventListener('click', () => {
        console.log('[ProposalFlow] YES clicked');
        showScreen('happy');
    });
}

if (seeGiftsBtn) {
    seeGiftsBtn.addEventListener('click', () => {
        showScreen('gifts');
    });
}

if (openGallery) openGallery.addEventListener('click', () => {
    showScreen('gallery');
    if (memoriesVideo) {
        const p = memoriesVideo.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
    }
});
if (openHeart) openHeart.addEventListener('click', () => showScreen('heart'));
if (openStory) openStory.addEventListener('click', () => showScreen('story'));

window.addEventListener('load', () => {
    loadCustomerConfig();

    setProgress('landing');
    resetLandingState();

    // Falling hearts effect (lightweight + non-blocking)
    if (heartsLayer && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        let heartTimer = null;

        const colors = ['#ff2f6d', '#ff5a9c', '#ffd1e1', '#ff7aa8'];

        const spawnHeart = () => {
            if (document.hidden) return;
            const heart = document.createElement('div');
            heart.className = 'falling-heart';
            heart.textContent = '❤';

            const size = 10 + Math.random() * 14;
            const left = Math.random() * 100;
            const duration = 4.5 + Math.random() * 4.5;
            const drift = (Math.random() - 0.5) * 120;
            const rotate = (Math.random() - 0.5) * 50;

            heart.style.left = `${left}vw`;
            heart.style.fontSize = `${size}px`;
            heart.style.color = colors[Math.floor(Math.random() * colors.length)];
            heart.style.setProperty('--drift', `${drift}px`);
            heart.style.transform = `translate3d(0, 0, 0) rotate(${rotate}deg)`;
            heart.style.animationDuration = `${duration}s`;

            heartsLayer.appendChild(heart);
            window.setTimeout(() => heart.remove(), duration * 1000 + 200);
        };

        const start = () => {
            if (heartTimer) return;
            heartTimer = window.setInterval(spawnHeart, 260);
        };

        const stop = () => {
            if (!heartTimer) return;
            window.clearInterval(heartTimer);
            heartTimer = null;
        };

        document.addEventListener('visibilitychange', () => {
            if (document.hidden) stop();
            else start();
        });

        start();
    }
});
