/* CricHeroes blog prototype: header menu, search panel, theme toggle, contents, reading progress, copy link.
   Plain JS, no dependencies. In WordPress the same behaviour ships through one WPCode snippet. */
(function () {
  var root = document.documentElement;
  var nav = document.querySelector('.ch-nav');

  /* Theme: light by default. The toggle saves the choice in this browser (localStorage "ch_theme"),
     the same key the live blog uses. ?theme=dark|light previews a theme without saving it. */
  var toggle = document.querySelector('.theme-toggle');
  function paintToggle() {
    if (!toggle) return;
    var dark = root.dataset.theme === 'dark';
    toggle.setAttribute('aria-pressed', String(dark));
    toggle.setAttribute('aria-label', dark ? 'Dark mode is on. Switch to light' : 'Switch to dark mode');
  }
  paintToggle();
  if (toggle) toggle.addEventListener('click', function () {
    var next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem('ch_theme', next); } catch (e) {}
    paintToggle();
  });

  if (nav) {
    var menuBtn = nav.querySelector('.ch-nav__menu');
    var searchBtn = nav.querySelector('.search-toggle');
    var panel = nav.querySelector('.search-panel');
    var setMenu = function (open) {
      nav.dataset.open = String(open);
      menuBtn.setAttribute('aria-expanded', String(open));
      menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      menuBtn.querySelector('[data-when="closed"]').hidden = open;
      menuBtn.querySelector('[data-when="open"]').hidden = !open;
    };
    var setSearch = function (open) {
      panel.hidden = !open;
      searchBtn.setAttribute('aria-expanded', String(open));
      if (open) panel.querySelector('input').focus();
    };
    menuBtn.addEventListener('click', function () { setSearch(false); setMenu(nav.dataset.open !== 'true'); });
    searchBtn.addEventListener('click', function () { setMenu(false); setSearch(panel.hidden); });

    /* Sub-menus: hover and focus open them on desktop (CSS); the arrow button opens them in the drawer and for touch. */
    nav.querySelectorAll('.nav-item > button.nav-link').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var item = btn.parentElement, open = item.dataset.open !== 'true';
        nav.querySelectorAll('.nav-item[data-open="true"]').forEach(function (i) {
          i.dataset.open = 'false'; i.querySelector('button').setAttribute('aria-expanded', 'false');
        });
        item.dataset.open = String(open);
        btn.setAttribute('aria-expanded', String(open));
      });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      setMenu(false); setSearch(false);
      nav.querySelectorAll('.nav-item[data-open="true"]').forEach(function (i) { i.dataset.open = 'false'; });
      if (document.activeElement && nav.contains(document.activeElement)) document.activeElement.blur();
    });
    document.addEventListener('click', function (e) {
      if (nav.contains(e.target)) return;
      setSearch(false);
      nav.querySelectorAll('.nav-item[data-open="true"]').forEach(function (i) { i.dataset.open = 'false'; });
    });
  }

  /* Reading progress (article page) */
  var bar = document.querySelector('.progress span'), article = document.querySelector('.prose');
  if (bar && article) {
    var tick = function () {
      var r = article.getBoundingClientRect(), total = r.height - window.innerHeight * 0.5;
      var done = Math.min(1, Math.max(0, -r.top / (total > 0 ? total : 1)));
      bar.style.width = (done * 100).toFixed(1) + '%';
    };
    window.addEventListener('scroll', tick, { passive: true });
    window.addEventListener('resize', tick);
    tick();
  }

  /* Contents: mark the section being read */
  var tocLinks = [].slice.call(document.querySelectorAll('.toc a'));
  if (tocLinks.length) {
    var heads = tocLinks.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); });
    var mark = function () {
      var on = -1;
      heads.forEach(function (h, i) { if (h && h.getBoundingClientRect().top <= 160) on = i; });
      tocLinks.forEach(function (a, i) { if (i === on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    };
    window.addEventListener('scroll', mark, { passive: true });
    mark();
  }
  /* Mobile contents closes after a jump */
  var tocM = document.querySelector('.toc-m');
  if (tocM) tocM.addEventListener('click', function (e) { if (e.target.closest('a')) tocM.open = false; });

  /* Copy link */
  document.querySelectorAll('[data-copy-link]').forEach(function (btn) {
    var status = document.getElementById('copy-status');
    btn.addEventListener('click', function () {
      var done = function () {
        btn.dataset.copied = 'true';
        if (status) status.textContent = 'Link copied.';
        setTimeout(function () { btn.dataset.copied = 'false'; if (status) status.textContent = ''; }, 2400);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(location.href).then(done, done);
      else done();
    });
  });

  /* Floating share and AI buttons (below 900 px): a tap opens that group and closes the other;
     an outside tap, Escape or choosing a link closes it. Copy link stays open so "copied" can be seen. */
  var grps = Array.prototype.slice.call(document.querySelectorAll('.float-grp'));
  var setGrp = function (g, open) { g.dataset.open = open ? 'true' : 'false'; g.querySelector('.float-grp__btn').setAttribute('aria-expanded', open ? 'true' : 'false'); };
  grps.forEach(function (g) {
    g.querySelector('.float-grp__btn').addEventListener('click', function () {
      var open = g.dataset.open !== 'true';
      grps.forEach(function (o) { setGrp(o, o === g && open); });
    });
  });
  if (grps.length) {
    document.addEventListener('click', function (e) {
      grps.forEach(function (g) { if (g.dataset.open === 'true' && (!g.contains(e.target) || e.target.closest('.float-grp__items a'))) setGrp(g, false); });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      grps.forEach(function (g) { if (g.dataset.open === 'true') { setGrp(g, false); g.querySelector('.float-grp__btn').focus(); } });
    });
  }

  /* Comment form: the prototype only shows the success message. WordPress handles the real post. */
  var form = document.querySelector('.comment-form');
  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault();
    var msg = form.querySelector('.form-msg');
    if (form.checkValidity()) { msg.hidden = false; form.reset(); }
  });

  /* Search: clear button empties the field and keeps the cursor in it */
  document.querySelectorAll('.search-clear').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var input = btn.parentNode.querySelector('.ch-input');
      if (!input) return;
      input.value = '';
      input.focus();
    });
  });
})();
