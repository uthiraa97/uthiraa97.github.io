(function () {
  'use strict';
  const root = document.documentElement;

  // ---- Theme toggle (remembers the choice; follows the OS until set) --
  const btn = document.querySelector('.theme');
  function setTheme(t, persist) {
    root.dataset.theme = t;
    if (persist) { try { localStorage.setItem('theme', t); } catch (e) {} }
    document.dispatchEvent(new Event('themechange'));
  }
  btn && btn.addEventListener('click', () => {
    setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark', true);
  });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
    let stored = null;
    try { stored = localStorage.getItem('theme'); } catch (err) {}
    if (!stored) setTheme(e.matches ? 'dark' : 'light', false);
  });

  // ---- Email assembled at runtime so scrapers don't harvest it --------
  document.querySelectorAll('a.email').forEach((a) => {
    const addr = a.dataset.u + '@' + a.dataset.d;
    a.href = 'mailto:' + addr;
    if (a.classList.contains('big')) a.textContent = addr;
  });

  // ---- BibTeX: show and copy -----------------------------------------
  document.querySelectorAll('button.bib').forEach((b) => {
    const pre = b.closest('.pub').querySelector('.bibtex');
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'copy';
    copy.textContent = 'Copy';
    const text = pre.textContent;
    pre.appendChild(copy);

    b.addEventListener('click', () => {
      const open = pre.hidden;
      pre.hidden = !open;
      b.setAttribute('aria-expanded', String(open));
    });
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(text);
        copy.textContent = 'Copied';
      } catch (e) {
        const r = document.createRange();
        r.selectNodeContents(pre);
        const s = getSelection(); s.removeAllRanges(); s.addRange(r);
        copy.textContent = 'Press Ctrl+C';
      }
      setTimeout(() => (copy.textContent = 'Copy'), 1800);
    });
  });

  // ---- Top bar border on scroll, and current-section highlight -------
  const bar = document.querySelector('.bar');
  const onScroll = () => bar.classList.toggle('scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Show the name in the bar only after the hero heading leaves view.
  const h1 = document.querySelector('.hero h1');
  if (h1 && 'IntersectionObserver' in window) {
    new IntersectionObserver(([en]) => bar.classList.toggle('show-name', !en.isIntersecting),
      { rootMargin: '-64px 0px 0px 0px' }).observe(h1);
  } else {
    bar.classList.add('show-name');
  }

  const links = new Map();
  document.querySelectorAll('.bar nav a').forEach((a) => links.set(a.hash.slice(1), a));
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        links.forEach((a) => a.removeAttribute('aria-current'));
        const a = links.get(en.target.id);
        if (a) a.setAttribute('aria-current', 'true');
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    links.forEach((_, id) => { const s = document.getElementById(id); if (s) io.observe(s); });
  }
})();
