(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  // Language: English (the page's own text) or Ukrainian, from the system language unless chosen
  const UK = window.I18N_UK;
  const meta = $('meta[name="description"]');
  const EN = {
    title: document.title, description: meta.content, isNew: 'new',
    noteLive: 'Live from pub.dev and GitHub, updated ',
    term: {
      help: 'commands: whoami, skills, apps, oss, hardware, writing, contact, github, medium, linkedin, upwork, x, clear',
      whoami: 'Alex Melnyk, software engineer since 2006: mobile, web, desktop, hardware.',
      notFound: (c) => `command not found: ${c}. Try help.`,
      opening: 'opening', sudo: 'nice try.', exit: 'exit 0 (the tab stays open)',
    },
    pkg: Object.fromEntries($$('#pkgs a.pkg').map((a) => [a.href.split('/').pop(), a.children[1].textContent])),
  };
  $$('[data-i18n]').forEach((el) => { EN[el.dataset.i18n] = el.textContent; });
  $$('[data-i18n-html]').forEach((el) => { EN[el.dataset.i18nHtml] = el.innerHTML; });
  const systemLang = (navigator.languages || [navigator.language]).some((l) => /^uk\b/i.test(l || '')) ? 'uk' : 'en';
  let lang = localStorage.getItem('lang') || systemLang;
  const D = () => (lang === 'uk' ? UK : EN);
  let lastStats = null;
  function applyLang() {
    const d = D();
    document.documentElement.lang = lang;
    document.title = d.title; meta.content = d.description;
    $$('[data-i18n]').forEach((el) => { const v = d[el.dataset.i18n]; if (v != null) el.textContent = v; });
    $$('[data-i18n-html]').forEach((el) => { const v = d[el.dataset.i18nHtml]; if (v != null) el.innerHTML = v; });
    $$('[data-lang]').forEach((s) => s.classList.toggle('on', s.dataset.lang === lang));
    if (lastStats) renderStats(lastStats);
  }
  $('.lang-btn').addEventListener('click', () => {
    lang = lang === 'uk' ? 'en' : 'uk';
    localStorage.setItem('lang', lang);
    applyLang();
  });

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

  // Highlight the menu item of the section in view
  const navLinks = new Map($$('a[href^="#"]', nav).map((a) => [a.getAttribute('href').slice(1), a]));
  const spy = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      navLinks.forEach((a, id) => {
        const on = id === e.target.id;
        a.classList.toggle('active', on);
        if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
    }
  }, { rootMargin: '-45% 0px -50% 0px' });
  $$('main section[id]').forEach((s) => spy.observe(s));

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
        const b = e.target, t0 = performance.now();
        const tick = (t) => { const end = +b.dataset.count, suf = b.dataset.suffix || ''; const p = Math.min(1, (t - t0) / 1200); b.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))) + suf; if (p < 1) requestAnimationFrame(tick); };
        requestAnimationFrame(tick);
      }
    }, { threshold: 0.6 });
    $$('[data-count]').forEach((b) => counters.observe(b));
  }

  applyLang();

  // Live stats from pub.dev and GitHub (cached 6 h; the page's own numbers are the fallback)
  const fmt = (n) => n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, '') + 'k' : String(n);
  const setStat = (key, value, text) => {
    const b = $(`[data-stat="${key}"]`); if (!b) return;
    b.dataset.count = String(value); b.dataset.suffix = text.replace(/^[\d.]+/, ''); b.textContent = text;
  };
  // pub.dev's search API sends no CORS header, so the package list is the table's rows (plus EXTRA).
  const EXTRA = [];
  const getJson = async (url) => { const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status); return r.json(); };
  async function fetchStats() {
    const known = new Map(Object.entries(EN.pkg));
    const names = new Set([...known.keys(), ...EXTRA]);
    const pkgs = await Promise.all([...names].map(async (name) => {
      const s = await getJson(`https://pub.dev/api/packages/${name}/score`);
      let desc = known.get(name);
      if (!desc) desc = (await getJson(`https://pub.dev/api/packages/${name}`)).latest.pubspec.description || '';
      return { name, desc, downloads: s.downloadCount30Days || 0, likes: s.likeCount || 0 };
    }));
    const repos = [];
    for (let page = 1; page < 6; page++) {
      const r = await getJson(`https://api.github.com/users/alex-melnyk/repos?per_page=100&type=owner&page=${page}`);
      repos.push(...r); if (r.length < 100) break;
    }
    const own = repos.filter((r) => !r.fork);
    return {
      at: Date.now(), pkgs,
      stars: own.reduce((a, r) => a + r.stargazers_count, 0),
      repoStars: Object.fromEntries(own.map((r) => [r.name, r.stargazers_count])),
    };
  }
  function renderStats(d) {
    lastStats = d;
    const L = D();
    const pkgs = d.pkgs.slice().sort((a, b) => b.downloads - a.downloads);
    const downloads = pkgs.reduce((a, p) => a + p.downloads, 0);
    setStat('packages', pkgs.length, String(pkgs.length));
    setStat('downloads', Math.round(downloads / 1000), fmt(downloads));
    setStat('likes', pkgs.reduce((a, p) => a + p.likes, 0), String(pkgs.reduce((a, p) => a + p.likes, 0)));
    setStat('stars', d.stars, String(d.stars));
    const table = $('#pkgs');
    $$('a.pkg', table).forEach((a) => a.remove());
    for (const p of pkgs) {
      const a = document.createElement('a');
      a.className = 'pkg'; a.setAttribute('role', 'row'); a.href = `https://pub.dev/packages/${encodeURIComponent(p.name)}`;
      for (const t of [p.name, (lang === 'uk' && UK.pkg[p.name]) || p.desc, fmt(p.downloads), p.likes ? '♥ ' + p.likes : L.isNew]) {
        const s = document.createElement('span'); s.setAttribute('role', 'cell'); s.textContent = t; a.appendChild(s);
      }
      table.appendChild(a);
    }
    $$('[data-repo]').forEach((b) => { const n = d.repoStars[b.dataset.repo]; if (n != null) b.textContent = '★ ' + n; });
    $('#stats-note').textContent = L.noteLive + new Date(d.at).toLocaleString(lang === 'uk' ? 'uk-UA' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' }) + '.';
  }
  (async () => {
    const KEY = 'stats-v1', TTL = 6 * 3600 * 1000;
    try {
      const cached = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (cached && Date.now() - cached.at < TTL) { renderStats(cached); return; }
      if (cached) renderStats(cached);
      const fresh = await fetchStats();
      localStorage.setItem(KEY, JSON.stringify(fresh));
      renderStats(fresh);
    } catch (e) { /* keep the numbers already on the page */ }
  })();

  // Terminal
  const out = $('#term-out');
  const form = $('#term-form');
  const input = $('#term-input');
  const history = []; let hi = 0;
  const go = (id) => { document.getElementById(id).scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); return `cd ./${id}`; };
  const open = (url) => { window.open(url, '_blank', 'noopener'); return `${D().term.opening} ${url}`; };
  const commands = {
    help: () => D().term.help,
    whoami: () => D().term.whoami,
    skills: () => go('skills'),
    apps: () => go('apps'),
    oss: () => go('open-source'),
    'open-source': () => go('open-source'),
    hardware: () => go('hardware'),
    writing: () => go('writing'),
    contact: () => go('contact'),
    github: () => open('https://github.com/alex-melnyk'),
    medium: () => open('https://medium.alexmelnyk.io/'),
    linkedin: () => open('https://www.linkedin.com/in/alex-melnyk/'),
    upwork: () => open('https://www.upwork.com/freelancers/~014f8e1c82e6fb4916'),
    x: () => open('https://twitter.com/askMelnyk'),
    twitter: () => open('https://twitter.com/askMelnyk'),
    date: () => new Date().toString(),
    ls: () => 'skills  apps  open-source  hardware  writing  contact',
    pwd: () => '/home/alex',
    sudo: () => D().term.sudo,
    exit: () => D().term.exit,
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
    if (fn) print(fn()); else print(D().term.notFound(cmd), 'err');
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
