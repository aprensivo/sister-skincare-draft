// Phase 1a draft. Everything here enhances content that is already readable without script.
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Menu drawer (phones)
  const menuBtn = $('.menu-btn'), menu = $('#menu');
  if (menuBtn && menu) {
    const set = (open) => {
      menu.classList.toggle('open', open);
      menuBtn.setAttribute('aria-expanded', String(open));
      menuBtn.querySelector('.sr').textContent = open ? 'Close menu' : 'Menu';
    };
    menuBtn.addEventListener('click', () => set(!menu.classList.contains('open')));
    menu.addEventListener('click', (e) => { if (e.target.closest('a')) set(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('open')) { set(false); menuBtn.focus(); } });
  }

  // Draft notices for controls that are switched off
  const toast = $('.toast');
  let tt;
  $$('[data-draft]').forEach((b) => b.addEventListener('click', () => {
    toast.textContent = `${b.dataset.draft} is switched off in this draft.`;
    toast.classList.add('show');
    clearTimeout(tt);
    tt = setTimeout(() => toast.classList.remove('show'), 2600);
  }));

  // Ingredient filter on the range (the live thing)
  const run = $('.run'), note = $('.filter-note');
  const names = { all: 'all', tallow: 'tallow', honey: 'honey', olive: 'olive oil', turmeric: 'turmeric' };
  const words = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
  function filter(key) {
    if (!run) return;
    $$('.chip').forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.filter === key)));
    let n = 0;
    $$('.frame', run).forEach((f) => {
      const hit = key === 'all' || f.dataset.ing.split(' ').includes(key);
      f.classList.toggle('is-out', !hit);
      if (hit) n++;
    });
    note.textContent = key === 'all' ? 'Showing all nine products.'
      : `${words[n][0].toUpperCase() + words[n].slice(1)} product${n === 1 ? '' : 's'} with ${names[key]}.`;
    const first = $$('.frame', run).find((f) => !f.classList.contains('is-out'));
    if (first) run.scrollTo({ left: first.offsetLeft - run.offsetLeft - parseFloat(getComputedStyle(run).paddingLeft), behavior: reduce ? 'auto' : 'smooth' });
  }
  $$('.chip').forEach((c) => c.addEventListener('click', () => filter(c.dataset.filter)));
  $$('.card-link[data-filter]').forEach((b) => b.addEventListener('click', () => {
    filter(b.dataset.filter);
    $('#range').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  }));
  $$('[data-filter-link]').forEach((a) => a.addEventListener('click', () => { if (run) filter(a.dataset.filterLink); }));

  // Ingredient cards dealt into a fan, pinned on wide screens
  const ing = $('.ingredients');
  const wide = matchMedia('(min-width: 990px)');
  if (ing && !reduce) {
    const cards = $$('.card', ing);
    let on = false;
    const tick = () => {
      if (!on) return;
      const r = ing.getBoundingClientRect();
      const span = ing.offsetHeight - innerHeight;
      const p = Math.min(1, Math.max(0, -r.top / (span * 0.8)));
      cards.forEach((c, i) => {
        const t = i === 0 ? 1 : Math.min(1, Math.max(0, p * 3.4 - (i - 1)));
        c.style.setProperty('--y', `${(1 - t) * 110}vh`);
      });
    };
    const setup = () => {
      on = wide.matches;
      ing.classList.toggle('pinned', on);
      if (!on) cards.forEach((c) => c.style.removeProperty('--y'));
      tick();
    };
    wide.addEventListener('change', setup);
    addEventListener('scroll', () => requestAnimationFrame(tick), { passive: true });
    setup();
  }

  // Before and after slider
  $$('[data-ba]').forEach((ba) => {
    const frame = $('.ba-frame', ba), range = $('.ba-range', ba);
    const set = () => frame.style.setProperty('--x', `${range.value}%`);
    range.addEventListener('input', set);
    set();
  });

  // Questions drawer: one card open at a time
  const qs = $$('.fq button');
  qs.forEach((b) => b.addEventListener('click', () => {
    const open = b.getAttribute('aria-expanded') === 'true';
    qs.forEach((o) => { o.setAttribute('aria-expanded', 'false'); document.getElementById(o.getAttribute('aria-controls')).hidden = true; });
    if (!open) { b.setAttribute('aria-expanded', 'true'); document.getElementById(b.getAttribute('aria-controls')).hidden = false; }
  }));

  // Quantity stepper
  const qty = $('#qty');
  $$('.qty-btn').forEach((b) => b.addEventListener('click', () => {
    qty.value = Math.min(9, Math.max(1, (parseInt(qty.value, 10) || 1) + Number(b.dataset.step)));
  }));

  // Ingredient index with preview (product page, precise pointers)
  const ix = $('[data-ix]');
  if (ix) {
    const frame = $('.ix-frame', ix), pic = $('img', frame), word = $('.ix-word', frame);
    const show = (row) => {
      ix.classList.add('active');
      $$('.ix-row', ix).forEach((r) => r.classList.toggle('on', r === row));
      frame.className = `ix-frame f-${row.dataset.field}`;
      if (row.dataset.pic) {
        pic.style.opacity = '1';
        pic.src = pic.src.replace(/p\/[^/]+-800\.webp$/, `p/${row.dataset.pic}-800.webp`);
      } else pic.style.opacity = '0';
      word.textContent = row.querySelector('.ix-plain').textContent;
    };
    $$('.ix-row', ix).forEach((r) => r.addEventListener('pointerenter', () => show(r)));
    ix.addEventListener('pointerleave', () => { ix.classList.remove('active'); $$('.ix-row', ix).forEach((r) => r.classList.remove('on')); });
  }

  // Entrances: heading, then text, then pictures, once per section
  if (!reduce && 'IntersectionObserver' in window) {
    const groups = $$('main section:not(.hero)');
    groups.forEach((s) => {
      const parts = $$('.h2, .h3, .lead-s, .chips, .frame, .ba, .slip, .facts > div, .story-text p, .fcard, .ix-row, .steps li, .del-cols > div, details, .pair', s);
      parts.forEach((el, i) => { el.classList.add('rv'); el.style.setProperty('--d', Math.min(i, 8)); });
    });
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -8% 0px' });
    $$('.rv').forEach((el) => {
      if (el.getBoundingClientRect().bottom < 0) el.classList.add('in'); else io.observe(el);
    });
  }
})();
