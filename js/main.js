// Carlos Pico portfolio — shared site script

// Sticky nav border
const nav = document.querySelector('.nav');
addEventListener('scroll', () => nav.classList.toggle('scrolled', scrollY > 8), {passive: true});

// Mobile menu
const menuBtn = document.querySelector('.menu-btn'), links = document.getElementById('nav-links');
menuBtn.addEventListener('click', () => {
  const open = links.classList.toggle('open');
  menuBtn.setAttribute('aria-expanded', open);
});
links.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
  links.classList.remove('open'); menuBtn.setAttribute('aria-expanded', false);
}));

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ===== Animated headers (home hero + inner page headers) =====
document.querySelectorAll('.hero, .page-hero').forEach(section => {
  // Split the headline into words for a staggered entrance
  const h1 = section.querySelector('h1');
  let i = 0;
  const delay = () => (0.15 + i++ * 0.07) + 's';
  const split = node => [...node.childNodes].forEach(n => {
    if (n.nodeType === 3) {
      const frag = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach(part => {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.append(part); return; }
        const s = document.createElement('span'); s.className = 'word'; s.textContent = part;
        s.style.animationDelay = delay(); frag.append(s);
      });
      n.replaceWith(frag);
    } else if (n.tagName === 'EM') {
      const s = document.createElement('span'); s.className = 'word'; s.style.animationDelay = delay();
      n.replaceWith(s); s.append(n);
    } else if (n.nodeType === 1) split(n);
  });
  if (h1) split(h1);
  const base = 0.15 + i * 0.07;
  ['.status', '.eyebrow', '.lede', '.hero-ctas', '.hero-facts'].forEach((sel, k) => {
    const el = section.querySelector(sel);
    if (!el) return;
    if (section.classList.contains('hero')) el.classList.add('intro');
    el.style.animationDelay = (sel === '.status' || sel === '.eyebrow' ? 0 : base + k * 0.12) + 's';
  });

  // Mouse position (for particles) and tilt on screenshots
  const tilt = section.querySelector('.tilt');
  let mx = -9999, my = -9999;
  if (!reduce && matchMedia('(hover: hover)').matches) {
    section.addEventListener('pointermove', e => {
      const r = section.getBoundingClientRect();
      mx = e.clientX - r.left; my = e.clientY - r.top;
      if (tilt) {
        const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5;
        tilt.style.transform = `rotateY(${x * 10}deg) rotateX(${-y * 8}deg)`;
      }
    });
    section.addEventListener('pointerleave', () => { mx = my = -9999; if (tilt) tilt.style.transform = ''; });
  }

  // Particle network
  const c = section.querySelector('.fx-bg');
  if (!c) return;
  const ctx = c.getContext('2d');
  let w, h, pts = [], running = false, raf;
  const resize = () => {
    const nw = section.clientWidth, nh = section.clientHeight;
    // Phones fire resize when the address bar shows/hides while scrolling.
    // Only rebuild when the section's size really changed, and keep existing dots.
    if (nw === w && nh === h) return;
    const ow = w, oh = h;
    w = nw; h = nh;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    c.width = w * dpr; c.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.min(110, Math.round(w * h / 13000));
    const make = () => ({
      x: Math.random() * w, y: Math.random() * h,
      vx: (Math.random() - .5) * .35, vy: (Math.random() - .5) * .35,
      r: Math.random() * 1.6 + .6
    });
    if (!pts.length) { pts = Array.from({length: n}, make); return; }
    for (const p of pts) { p.x *= w / ow; p.y *= h / oh; }
    while (pts.length < n) pts.push(make());
    pts.length = n;
  };
  const LINK = 130, MOUSE = 180;
  const draw = () => {
    ctx.clearRect(0, 0, w, h);
    for (const p of pts) {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > w) p.vx *= -1;
      if (p.y < 0 || p.y > h) p.vy *= -1;
      const dx = mx - p.x, dy = my - p.y, d = Math.hypot(dx, dy);
      if (d < MOUSE && d > 0) { p.x -= dx / d * .6; p.y -= dy / d * .6; } // drift away from the cursor
    }
    for (let a = 0; a < pts.length; a++) {
      const p = pts[a];
      for (let b = a + 1; b < pts.length; b++) {
        const q = pts[b], d = Math.hypot(p.x - q.x, p.y - q.y);
        if (d < LINK) {
          ctx.strokeStyle = `rgba(212,255,58,${(1 - d / LINK) * .22})`;
          ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
        }
      }
      const dm = Math.hypot(mx - p.x, my - p.y);
      if (dm < MOUSE * 1.3) {
        ctx.strokeStyle = `rgba(212,255,58,${(1 - dm / (MOUSE * 1.3)) * .5})`;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(mx, my); ctx.stroke();
      }
      ctx.fillStyle = dm < MOUSE ? 'rgba(212,255,58,.95)' : 'rgba(242,239,232,.55)';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    }
    if (running) raf = requestAnimationFrame(draw);
  };
  const start = () => { if (!running && !reduce && !document.hidden) { running = true; raf = requestAnimationFrame(draw); } };
  const stop = () => { running = false; cancelAnimationFrame(raf); };
  resize();
  if (reduce) draw(); // one still frame
  let visible = false;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible ? start() : stop(); }).observe(section);
  document.addEventListener('visibilitychange', () => document.hidden ? stop() : visible && start());
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { resize(); if (reduce) draw(); }, 150); });
});

// Reveal on scroll
const io = new IntersectionObserver(entries => entries.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
}), {threshold: .12, rootMargin: '0px 0px -40px 0px'});
document.querySelectorAll('.reveal').forEach(el => {
  const sibs = el.parentElement.querySelectorAll(':scope > .reveal').length;
  el.style.transitionDelay = (sibs > 1 ? ([...el.parentElement.children].indexOf(el) % 4) * 80 : 0) + 'ms';
  io.observe(el);
});

// Contact page: preselect plan from ?plan=, send form via email app
const form = document.getElementById('contact-form');
if (form) {
  const planMap = {Starter: 'Starter website', Business: 'Business website', Custom: 'Custom / online orders'};
  const plan = new URLSearchParams(location.search).get('plan');
  if (planMap[plan]) form.querySelector('select[name=plan]').value = planMap[plan];
  form.addEventListener('submit', e => {
    e.preventDefault();
    const f = new FormData(form);
    const subject = `Website inquiry from ${f.get('name')}${f.get('business') ? ' (' + f.get('business') + ')' : ''}`;
    const body = `Name: ${f.get('name')}\nBusiness: ${f.get('business') || '-'}\nContact: ${f.get('reply')}\nInterested in: ${f.get('plan')}\n\n${f.get('message')}`;
    location.href = `mailto:morenocarlos1525@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });
}

document.getElementById('year').textContent = new Date().getFullYear();
