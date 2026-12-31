// Pico Digital — shared site script

// Nav: thin border once the page scrolls
const nav = document.querySelector('.nav');
addEventListener('scroll', () => nav.classList.toggle('scrolled', scrollY > 8), {passive: true});

// Mobile menu
const menuBtn = document.querySelector('.menu-btn'), navLinks = document.getElementById('nav-links');
const setMenu = open => {
  navLinks.classList.toggle('open', open);
  menuBtn.setAttribute('aria-expanded', open);
  menuBtn.textContent = open ? 'Close' : 'Menu';
};
menuBtn.addEventListener('click', () => setMenu(!navLinks.classList.contains('open')));
navLinks.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setMenu(false)));
addEventListener('keydown', e => { if (e.key === 'Escape' && navLinks.classList.contains('open')) { setMenu(false); menuBtn.focus(); } });

// One subtle entrance: fade up as sections come into view
const io = new IntersectionObserver(entries => entries.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
}), {rootMargin: '0px 0px -8% 0px'});
document.querySelectorAll('.fade').forEach(el => {
  const top = el.closest('.hero, .page-hero');
  if (top) el.style.transitionDelay = [...top.querySelectorAll('.fade')].indexOf(el) * 90 + 'ms';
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
      else acts.push({icon: 'form', title: 'Send a message', sub: 'Go to the contact form', href: '/contact#contact-form'});
      acts.push({icon: 'copy', title: 'Copy email', sub: 'Paste it in any email app', run: () => copy(email)});
      acts.push({icon: 'mail', title: 'Open email app', sub: 'Write from your own email', href: 'mailto:' + email});
      open('Email', email, acts);
    }
  }));
})();
