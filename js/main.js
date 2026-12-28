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

// Phone / email links: open a small in-page menu instead of jumping straight to another app
(() => {
  const links = document.querySelectorAll('a[href^="tel:"], a[href^="mailto:"]');
  if (!links.length) return;
  const icon = {
    call: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
    text: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    form: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 6-10 7L2 6"/>'
  };
  const svg = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icon[k]}</svg>`;

  const sheet = document.createElement('div');
  sheet.className = 'csheet';
  sheet.hidden = true;
  sheet.innerHTML = `<div class="csheet-backdrop" data-close></div>
    <div class="csheet-panel" role="dialog" aria-modal="true" aria-labelledby="csheet-title">
      <div class="csheet-grab" aria-hidden="true"></div>
      <p class="csheet-label" id="csheet-title"></p>
      <p class="csheet-value"></p>
      <div class="csheet-actions"></div>
      <button type="button" class="csheet-cancel" data-close>Cancel</button>
    </div>`;
  const toast = document.createElement('div');
  toast.className = 'csheet-toast'; toast.setAttribute('role', 'status');
  document.body.append(sheet, toast);
  const $ = s => sheet.querySelector(s);
  let lastFocus, tt;

  const showToast = msg => {
    toast.textContent = msg; toast.classList.add('show');
    clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('show'), 1800);
  };
  const copy = async text => {
    try { await navigator.clipboard.writeText(text); }
    catch { const t = document.createElement('textarea'); t.value = text; document.body.append(t); t.select(); document.execCommand('copy'); t.remove(); }
    close(); showToast('Copied: ' + text);
  };
  const open = (label, value, actions) => {
    lastFocus = document.activeElement;
    $('.csheet-label').textContent = label;
    $('.csheet-value').textContent = value;
    const box = $('.csheet-actions'); box.innerHTML = '';
    for (const a of actions) {
      const el = document.createElement(a.href ? 'a' : 'button');
      el.className = 'csheet-btn';
      if (a.href) el.href = a.href; else el.type = 'button';
      el.innerHTML = `<span class="csheet-ic">${svg(a.icon)}</span><span><b>${a.title}</b><small>${a.sub}</small></span>`;
      el.addEventListener('click', e => { if (a.run) { e.preventDefault(); a.run(); } else close(); });
      box.append(el);
    }
    sheet.hidden = false;
    requestAnimationFrame(() => { sheet.classList.add('open'); box.firstElementChild.focus(); });
    document.documentElement.style.overflow = 'hidden';
  };
  const close = () => {
    if (sheet.hidden) return;
    sheet.classList.remove('open');
    document.documentElement.style.overflow = '';
    setTimeout(() => { sheet.hidden = true; }, 220);
    if (lastFocus) lastFocus.focus({preventScroll: true});
  };
  sheet.addEventListener('click', e => { if (e.target.closest('[data-close]')) close(); });
  addEventListener('keydown', e => { if (e.key === 'Escape') close(); });

  const prettyPhone = n => { const d = n.replace(/\D/g, '').replace(/^1/, ''); return d.length === 10 ? `(${d.slice(0,3)}) ${d.slice(3,6)}-${d.slice(6)}` : n; };
  links.forEach(a => a.addEventListener('click', e => {
    const href = a.getAttribute('href');
    e.preventDefault();
    if (href.startsWith('tel:')) {
      const num = href.slice(4), shown = prettyPhone(num);
      open('Phone', shown, [
        {icon: 'call', title: 'Call', sub: 'Talk to me now', href: 'tel:' + num},
        {icon: 'text', title: 'Text', sub: 'Send me a text message', href: 'sms:' + num},
        {icon: 'copy', title: 'Copy number', sub: 'Save it for later', run: () => copy(shown)}
      ]);
    } else {
      const email = href.slice(7).split('?')[0];
      const form = document.getElementById('contact-form');
      const acts = [];
      if (form) acts.push({icon: 'form', title: 'Send a message here', sub: 'Use the form on this page', run: () => {
        close(); form.scrollIntoView({behavior: 'smooth', block: 'center'});
        setTimeout(() => form.querySelector('input, textarea')?.focus({preventScroll: true}), 450);
      }});
      else acts.push({icon: 'form', title: 'Send a message', sub: 'Go to the contact form', href: 'contact.html#contact-form'});
      acts.push({icon: 'copy', title: 'Copy email', sub: 'Paste it in any email app', run: () => copy(email)});
      acts.push({icon: 'mail', title: 'Open email app', sub: 'Write from your own email', href: 'mailto:' + email});
      open('Email', email, acts);
    }
  }));
})();
