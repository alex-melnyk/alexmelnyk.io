(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  // Mobile menu
  const btn = $('.menu-btn');
  const nav = $('#nav');
  btn.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    btn.setAttribute('aria-expanded', String(open));
  });
  $$('a', nav).forEach((a) => a.addEventListener('click', () => {
    nav.classList.remove('open');
    btn.setAttribute('aria-expanded', 'false');
  }));

  // Scroll reveal
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }, { threshold: 0.1 });
  $$('.reveal').forEach((el, i) => { el.style.setProperty('--d', (i % 4) * 60 + 'ms'); io.observe(el); });

  // Hero: type "whoami", then reveal the log lines
  const type = $('.type');
  const logs = $$('.term-out .log');
  const showLogs = () => logs.forEach((l, i) => setTimeout(() => l.classList.add('in'), reduce ? 0 : 160 * i));
  if (reduce) { showLogs(); } else {
    const text = type.dataset.text; type.textContent = '';
    [...text].forEach((ch, i) => setTimeout(() => { type.textContent += ch; if (i === text.length - 1) setTimeout(showLogs, 250); }, 350 + i * 90));
  }

  // Count-up numbers
  if (!reduce) {
    const counters = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        counters.unobserve(e.target);
        const b = e.target, end = +b.dataset.count, suf = b.dataset.suffix || '', t0 = performance.now();
        const tick = (t) => { const p = Math.min(1, (t - t0) / 1200); b.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))) + suf; if (p < 1) requestAnimationFrame(tick); };
        requestAnimationFrame(tick);
      }
    }, { threshold: 0.6 });
    $$('[data-count]').forEach((b) => counters.observe(b));
  }

  // Terminal
  const out = $('#term-out');
  const form = $('#term-form');
  const input = $('#term-input');
  const history = []; let hi = 0;
  const go = (id) => { document.getElementById(id).scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); return `cd ./${id}`; };
  const open = (url) => { window.open(url, '_blank', 'noopener'); return `opening ${url}`; };
  const commands = {
    help: () => 'commands: whoami, skills, apps, oss, hardware, writing, contact, github, medium, x, clear',
    whoami: () => 'Alex Melnyk, software engineer since 2006: mobile, web, desktop, hardware.',
    skills: () => go('skills'),
    apps: () => go('apps'),
    oss: () => go('open-source'),
    'open-source': () => go('open-source'),
    hardware: () => go('hardware'),
    writing: () => go('writing'),
    contact: () => go('contact'),
    github: () => open('https://github.com/alex-melnyk'),
    medium: () => open('https://medium.alexmelnyk.io/'),
    x: () => open('https://twitter.com/askMelnyk'),
    twitter: () => open('https://twitter.com/askMelnyk'),
    date: () => new Date().toString(),
    ls: () => 'skills  apps  open-source  hardware  writing  contact',
    pwd: () => '/home/alex',
    sudo: () => 'nice try.',
    exit: () => 'exit 0 (the tab stays open)',
  };
  const print = (text, cls) => {
    const p = document.createElement('p');
    if (cls) p.className = cls;
    p.textContent = text;
    out.appendChild(p);
    out.scrollTop = out.scrollHeight;
  };
  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const raw = input.value.trim(); input.value = '';
    if (!raw) return;
    history.push(raw); hi = history.length;
    print('$ ' + raw, 'muted');
    let cmd = raw.toLowerCase().split(/\s+/)[0];
    if (cmd === 'cd' || cmd === 'cat' || cmd === 'ls' && raw.includes(' ')) cmd = raw.toLowerCase().split(/\s+/)[1].replace(/^\.\//, '').replace(/\.json$/, '');
    if (cmd === 'clear') { out.textContent = ''; return; }
    const fn = commands[cmd];
    if (fn) print(fn()); else print(`command not found: ${cmd}. Try help.`, 'err');
  });
  input.addEventListener('keydown', (ev) => {
    if (ev.key === 'ArrowUp' && hi > 0) { input.value = history[--hi]; ev.preventDefault(); }
    if (ev.key === 'ArrowDown') { hi = Math.min(history.length, hi + 1); input.value = history[hi] || ''; ev.preventDefault(); }
  });
  // "/" focuses the terminal, unless typing elsewhere
  document.addEventListener('keydown', (ev) => {
    if (ev.key !== '/' || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    const t = ev.target; if (t.matches && t.matches('input, textarea, [contenteditable]')) return;
    ev.preventDefault(); input.focus({ preventScroll: false });
  });
})();
