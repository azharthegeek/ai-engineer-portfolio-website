/* ============================================================
   Portfolio JS — nav state, mobile menu, reveal on scroll
   ============================================================ */

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Headline token stream (runs first, before first paint) ---------- */
(() => {
  const h1 = document.querySelector('.stream');
  if (!h1 || reduceMotion) return;

  const walker = document.createTreeWalker(h1, NodeFilter.SHOW_TEXT);
  const texts = [];
  while (walker.nextNode()) texts.push(walker.currentNode);

  let n = 0;
  texts.forEach((node) => {
    const frag = document.createDocumentFragment();
    // split keeps the whitespace runs, which stay as plain text nodes
    node.data.split(/(\s+)/).forEach((part) => {
      if (!part) return;
      if (!part.trim()) { frag.appendChild(document.createTextNode(part)); return; }
      const tok = document.createElement('span');
      tok.className = 'tok';
      tok.style.setProperty('--i', n++);
      tok.setAttribute('aria-hidden', 'true');
      tok.textContent = part;
      frag.appendChild(tok);
    });
    node.replaceWith(frag);
  });
  if (!n) return;

  const caret = document.createElement('span');
  caret.className = 'caret';
  caret.setAttribute('aria-hidden', 'true');
  h1.classList.add('streaming');
  // the caret joins once the last word starts to appear, so it never floats in empty space
  setTimeout(() => h1.appendChild(caret), (n - 1) * 90 + 120 + 200);
  // last token lands at n*90 + 120 + 450ms; the caret lingers ~900ms after that
  setTimeout(() => h1.classList.add('streamed'), n * 90 + 120 + 450 + 900);
})();

/* ---------- Nav state + active link + scroll progress ---------- */
const nav = document.querySelector('.nav');
const progress = document.querySelector('.nav .progress');
const navLinks = document.querySelectorAll('.nav-link');
const sections = [...document.querySelectorAll('section[id]')];

const linked = new Set([...navLinks].map((l) => l.dataset.target));

function setProgress(y) {
  if (!progress) return;
  const max = document.documentElement.scrollHeight - window.innerHeight;
  const p = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
  progress.style.setProperty('--p', p.toFixed(4));
}

function onScroll() {
  const y = window.scrollY;
  if (nav) nav.classList.toggle('scrolled', y > 24);
  setProgress(y);

  const mid = y + window.innerHeight * 0.35;
  let active = null;
  for (const s of sections) {
    // sections without a nav link keep the previous link lit
    if (s.offsetTop <= mid && (linked.has(s.id) || s.id === 'top' || s.id === 'contact')) active = s.id;
  }
  navLinks.forEach((l) => l.classList.toggle('active', l.dataset.target === active));
}
window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('resize', () => setProgress(window.scrollY));
onScroll();

/* ---------- Mobile menu ---------- */
(() => {
  const toggle = document.querySelector('.nav-toggle');
  const menu = document.getElementById('mobile-menu');
  if (!toggle || !menu) return;

  function setOpen(open) {
    document.body.classList.toggle('menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.setAttribute('aria-hidden', String(!open));
    document.body.style.overflow = open ? 'hidden' : '';
    // keep keyboard focus and taps out of the page hidden behind the menu
    document.querySelectorAll('main, .footer').forEach((el) => { el.inert = open; });
  }
  toggle.addEventListener('click', () => setOpen(!document.body.classList.contains('menu-open')));
  menu.querySelectorAll('a[href]').forEach((l) => l.addEventListener('click', () => setOpen(false)));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setOpen(false); });
  window.addEventListener('resize', () => { if (window.innerWidth > 768) setOpen(false); });
})();

/* ---------- Reveal on view (staggered within each parent) ---------- */
(() => {
  const items = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) {
    items.forEach((el) => el.classList.add('in'));
    return;
  }
  // siblings revealed together get a small stagger
  const groups = new Map();
  items.forEach((el) => {
    const parent = el.parentElement;
    const i = groups.get(parent) || 0;
    el.style.setProperty('--d', `${Math.min(i, 5) * 70}ms`);
    groups.set(parent, i + 1);
  });

  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      io.unobserve(e.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  items.forEach((el) => io.observe(el));
})();

/* ---------- Stat count-up (once, when the proof grid scrolls in) ---------- */
(() => {
  const grid = document.querySelector('.proof-grid');
  const nums = [...document.querySelectorAll('[data-count]')].filter((el) => Number.isFinite(parseFloat(el.dataset.count)));
  if (reduceMotion || !grid || !nums.length || !('IntersectionObserver' in window)) return;

  const DURATION = 1200;
  function run() {
    let start = 0;
    nums.forEach((el) => { el.textContent = `0${el.dataset.suffix || ''}`; });
    function frame(now) {
      if (!start) start = now;
      const t = Math.min(1, (now - start) / DURATION);
      const eased = 1 - Math.pow(1 - t, 3); // ease-out cubic
      nums.forEach((el) => {
        const target = parseFloat(el.dataset.count);
        el.textContent = (t < 1 ? Math.round(target * eased) : target) + (el.dataset.suffix || '');
      });
      if (t < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  const io = new IntersectionObserver((entries) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    io.disconnect();
    run();
  }, { threshold: 0.4 });
  io.observe(grid);
})();

/* ---------- Footer year ---------- */
document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });

/* ---------- Pause offscreen animations (CSS reads .paused) ---------- */
(() => {
  const animated = document.querySelectorAll('.hero, .marquee');
  if (!animated.length || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => e.target.classList.toggle('paused', !e.isIntersecting));
  });
  animated.forEach((el) => io.observe(el));
})();

/* ---------- Lightbox (a[data-lightbox] galleries) ---------- */
(() => {
  if (!document.querySelector('a[data-lightbox]')) return;

  let box, img, caption, count, live, closeBtn, prevBtn, nextBtn;
  let group = [];
  let index = 0;
  let trigger = null;
  let closeTimer = 0;
  let touchX = null;
  let touchY = 0;

  const isOpen = () => !!box && box.classList.contains('open');

  function build() {
    box = document.createElement('div');
    box.className = 'lightbox';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', 'Image viewer');
    box.hidden = true;
    box.innerHTML =
      '<button type="button" class="lightbox-close" aria-label="Close">×</button>' +
      '<button type="button" class="lightbox-prev" aria-label="Previous image">←</button>' +
      '<figure class="lightbox-figure"><img class="lightbox-img" alt=""><figcaption class="lightbox-caption"></figcaption></figure>' +
      '<button type="button" class="lightbox-next" aria-label="Next image">→</button>' +
      '<span class="lightbox-count" aria-hidden="true"></span>' +
      '<span class="sr-only" aria-live="polite"></span>';
    document.body.appendChild(box);

    img = box.querySelector('.lightbox-img');
    caption = box.querySelector('.lightbox-caption');
    count = box.querySelector('.lightbox-count');
    live = box.querySelector('.sr-only');
    closeBtn = box.querySelector('.lightbox-close');
    prevBtn = box.querySelector('.lightbox-prev');
    nextBtn = box.querySelector('.lightbox-next');

    closeBtn.addEventListener('click', close);
    prevBtn.addEventListener('click', () => show(index - 1));
    nextBtn.addEventListener('click', () => show(index + 1));
    // backdrop = the overlay itself or the figure area around the image
    box.addEventListener('click', (e) => {
      if (e.target === box || e.target.classList.contains('lightbox-figure')) close();
    });
    // single-finger horizontal swipe only, so pinch-zoom never flips the image
    box.addEventListener('touchstart', (e) => {
      touchX = e.touches.length === 1 ? e.touches[0].clientX : null;
      touchY = e.touches[0].clientY;
    }, { passive: true });
    box.addEventListener('touchcancel', () => { touchX = null; }, { passive: true });
    box.addEventListener('touchend', (e) => {
      if (touchX === null || e.touches.length) return;
      const dx = e.changedTouches[0].clientX - touchX;
      const dy = e.changedTouches[0].clientY - touchY;
      touchX = null;
      if (window.visualViewport && window.visualViewport.scale > 1.01) return;
      if (group.length > 1 && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) show(index + (dx < 0 ? 1 : -1));
    }, { passive: true });
  }

  function show(i) {
    const n = group.length;
    index = ((i % n) + n) % n; // wrap around
    const a = group[index];
    const text = a.dataset.caption || '';
    const thumb = a.querySelector('img');
    if (img.src !== a.href) {
      // hide the old picture until the new one has loaded, so caption and image always match
      img.classList.add('loading');
      img.onload = img.onerror = () => img.classList.remove('loading');
      img.src = a.href;
    }
    img.alt = (thumb && thumb.alt) || text;
    caption.textContent = text;
    caption.hidden = !text;
    count.textContent = `${index + 1} / ${n}`;
    prevBtn.hidden = nextBtn.hidden = count.hidden = n < 2;
    live.textContent = `${img.alt || 'Image'} (${index + 1} of ${n})`;
    if (n > 1) { // preload both neighbours
      new Image().src = group[(index + 1) % n].href;
      new Image().src = group[(index - 1 + n) % n].href;
    }
  }

  function open(a) {
    if (!box) build();
    clearTimeout(closeTimer);
    if (!isOpen()) trigger = a;
    group = [...document.querySelectorAll('a[data-lightbox]')]
      .filter((el) => el.dataset.lightbox === a.dataset.lightbox);
    show(group.indexOf(a));
    box.hidden = false;
    void box.offsetWidth; // force reflow so the fade-in runs
    box.classList.add('open');
    document.body.classList.add('lightbox-open');
    closeBtn.focus();
  }

  function close() {
    if (!isOpen()) return;
    box.classList.remove('open');
    document.body.classList.remove('lightbox-open');
    if (trigger && document.contains(trigger)) trigger.focus();
    trigger = null;
    closeTimer = setTimeout(() => {
      box.hidden = true;
      img.removeAttribute('src');
    }, 250);
  }

  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest && e.target.closest('a[data-lightbox]');
    if (!a) return;
    e.preventDefault();
    open(a);
  });

  document.addEventListener('keydown', (e) => {
    if (!isOpen()) return;
    if (e.key === 'Escape') return close();
    if (e.key === 'ArrowLeft' && group.length > 1) return show(index - 1);
    if (e.key === 'ArrowRight' && group.length > 1) return show(index + 1);
    if (e.key !== 'Tab') return;
    // trap focus within the visible buttons
    const btns = [closeBtn, prevBtn, nextBtn].filter((b) => !b.hidden);
    const at = btns.indexOf(document.activeElement);
    e.preventDefault();
    btns[(at + (e.shiftKey ? -1 : 1) + btns.length) % btns.length].focus();
  });
})();
