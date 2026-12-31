const header = document.querySelector('.site-nav');
const toggle = header.querySelector('.site-nav__toggle');
const menu = header.querySelector('.site-nav__links');
const links = [...menu.querySelectorAll('a')];
const targets = links.map(link => document.querySelector(link.hash));
const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
const year = document.getElementById('year');
year.textContent = new Date().getFullYear();

function setMenuOpen(open) {
    toggle.setAttribute('aria-expanded', String(open));
    menu.classList.toggle('is-open', open);
}

toggle.addEventListener('click', () => setMenuOpen(!menu.classList.contains('is-open')));
document.addEventListener('click', event => {
    if (!header.contains(event.target) || event.target.closest('a')) setMenuOpen(false);
});
document.addEventListener('focusin', event => {
    if (!header.contains(event.target)) setMenuOpen(false);
});
document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.classList.contains('is-open')) {
        setMenuOpen(false);
        toggle.focus();
    }
});
window.matchMedia('(max-width: 768px)').addEventListener('change', () => setMenuOpen(false));

let active = -1;
function updateLocation() {
    const boundary = header.offsetHeight + 64;
    const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
    let index = -1;
    targets.forEach((section, i) => {
        if (section.getBoundingClientRect().top <= boundary) index = i;
    });
    if (atEnd) index = targets.length - 1;
    if (index === active) return;
    links[active]?.removeAttribute('aria-current');
    links[index]?.setAttribute('aria-current', 'location');
    active = index;
}
window.addEventListener('scroll', updateLocation, {passive: true});
window.addEventListener('resize', updateLocation);
window.addEventListener('load', updateLocation);
updateLocation();

// The card and its button share one link and a single keyboard stop.
const projectLinks = document.querySelectorAll('.project-card a.btn');
projectLinks.forEach(link => {
    const card = link.closest('.project-card');
    const title = card.querySelector('h3').textContent;
    const destination = link.target === '_blank' ? ' (opens in a new tab)' : '';
    link.setAttribute('aria-label', link.textContent + ' — ' + title + destination);
});

const surfaces = document.querySelectorAll(
    '.hero__actions a, .site-nav__cta a, .contact__card, .contact-form button, .project-card a.btn'
);
surfaces.forEach(control => {
    const surface = control.closest('.project-card') || control;
    surface.addEventListener('pointermove', event => {
        if (motion.matches || event.pointerType === 'touch') return;
        const box = surface.getBoundingClientRect();
        surface.style.setProperty('--x', (event.clientX - box.left) + 'px');
        surface.style.setProperty('--y', (event.clientY - box.top) + 'px');
    }, {passive: true});

    function pulse(event) {
        if (motion.matches || !surface.animate || control.disabled) return;
        const box = surface.getBoundingClientRect();
        const x = event.type === 'keydown' ? box.width / 2 : event.clientX - box.left;
        const y = event.type === 'keydown' ? box.height / 2 : event.clientY - box.top;
        const radius = Math.min(225, Math.hypot(Math.max(x, box.width - x), Math.max(y, box.height - y)));
        const wave = document.createElement('span');
        wave.className = 'press-wave';
        wave.setAttribute('aria-hidden', 'true');
        wave.style.width = wave.style.height = 2 * radius + 'px';
        wave.style.left = (x - radius) + 'px';
        wave.style.top = (y - radius) + 'px';
        surface.append(wave);
        const effect = wave.animate([
            { transform: 'scale(0)', opacity: 0.8 },
            { transform: 'scale(1)', opacity: 0 }
        ], { duration: 420, easing: 'ease-out', fill: 'forwards' });
        effect.onfinish = effect.oncancel = () => wave.remove();
    }
    control.addEventListener('pointerdown', event => {
        if (event.button === 0 && event.isPrimary) pulse(event);
    }, {passive: true});
    control.addEventListener('keydown', event => {
        if (!event.repeat && (event.key === 'Enter' || (event.key === ' ' && control.matches('button')))) {
            pulse(event);
        }
    });
});

// Content starts visible. Only animate offscreen sections on first entry.
if (!motion.matches && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            const element = entry.target;
            observer.unobserve(element);
            element.classList.replace('is-pending', 'is-entering');
            const done = () => element.classList.remove('is-entering');
            element.addEventListener('animationend', done, {once: true});
            element.addEventListener('animationcancel', done, {once: true});
            window.setTimeout(done, 600);
        }
    });
    document.querySelectorAll('.reveal').forEach(element => {
        if (element.getBoundingClientRect().top < window.innerHeight) return;
        element.classList.add('is-pending');
        observer.observe(element);
    });
    motion.addEventListener('change', () => {
        observer.disconnect();
        document.querySelectorAll('.reveal').forEach(el => el.classList.remove('is-pending', 'is-entering'));
    }, {once: true});
}

const form = document.querySelector('.contact-form');
const submit = form.querySelector('button[type="submit"]');
const submitLabel = submit.querySelector('span');
function setSending(busy) {
    submit.disabled = busy;
    submitLabel.textContent = busy ? 'Sending…' : 'Send Message';
    submit.setAttribute('aria-busy', String(busy));
}
form.addEventListener('submit', event => {
    if (submit.disabled) {
        event.preventDefault();
        return;
    }
    setSending(true);
});
window.addEventListener('pageshow', () => setSending(false));
