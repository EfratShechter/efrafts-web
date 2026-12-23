// The menu and the inquiry forms are the kit's (static/kit/system.js): the nav toggle and form.form.

function showMsg(el, ok, text) {
  el.textContent = text;
  el.className = 'newsletter-msg form-msg ' + (ok ? 'ok' : 'err');
  el.hidden = false;
}

// The top menu on a computer: a click on the word opens its panel; another click, a click outside or Escape closes it.
// On a phone the kit's own sheet does this.
(function () {
  var wide = window.matchMedia('(min-width: 1024px)');
  var item = document.querySelector('.nav__links .nav__item:has(> .nav__menu)');
  if (!item) return;
  var word = item.querySelector('.nav__link');
  function set(open) {
    item.classList.toggle('is-drop', open);
    if (wide.matches) word.setAttribute('aria-expanded', String(open)); else word.removeAttribute('aria-expanded');
  }
  set(false);
  word.addEventListener('click', function (e) {
    if (!wide.matches) return;
    e.preventDefault();
    set(!item.classList.contains('is-drop'));
  });
  document.addEventListener('click', function (e) { if (!item.contains(e.target)) set(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') set(false); });
  item.addEventListener('focusout', function (e) { if (e.relatedTarget && !item.contains(e.relatedTarget)) set(false); });
  item.querySelector('.nav__menu').addEventListener('click', function (e) { if (e.target.closest('a')) set(false); });
  wide.addEventListener('change', function () { set(false); });
})();

// Newsletter
document.querySelectorAll('form.newsletter-form').forEach(function (form) {
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var box = form.closest('.newsletter');
    var msg = box.querySelector('.newsletter-msg');
    fetch('/api/newsletter', { method: 'POST', body: new FormData(form) })
      .then(function (r) { return r.json(); })
      .then(function (res) {
        showMsg(msg, res.ok, res.ok ? box.getAttribute('data-success') : (res.error || 'משהו השתבש.'));
        if (res.ok) form.reset();
      })
      .catch(function () { showMsg(msg, false, 'ההרשמה לא נשלחה. הפרטים נשמרו כאן, נסו שוב.'); });
  });
});

// ---------- Cookie consent ----------
(function () {
  var NAME = 'es_consent';
  var MAX_AGE = 60 * 60 * 24 * 182; // ~6 months
  var bar = document.getElementById('cookie-bar');
  var dialog = document.getElementById('cookie-dialog');
  var form = document.getElementById('cookie-form');
  var gaId = document.body.getAttribute('data-ga');

  function read() {
    var m = document.cookie.match(/(?:^|;\s*)es_consent=([^;]*)/);
    if (!m) return null;
    try { return JSON.parse(decodeURIComponent(m[1])); } catch (e) { return null; }
  }

  function write(choice) {
    choice.v = 1;
    choice.ts = new Date().toISOString().slice(0, 10);
    var secure = location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = NAME + '=' + encodeURIComponent(JSON.stringify(choice)) +
      '; Max-Age=' + MAX_AGE + '; Path=/; SameSite=Lax' + secure;
  }

  function loadAnalytics() {
    if (!gaId || window.__gaLoaded) return;
    window.__gaLoaded = true;
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(gaId);
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', gaId, { anonymize_ip: true });
  }

  function clearAnalyticsCookies() {
    document.cookie.split(';').forEach(function (c) {
      var name = c.split('=')[0].trim();
      if (/^_ga/.test(name) || name === '_gid') {
        ['', '; domain=' + location.hostname, '; domain=.' + location.hostname.replace(/^www\./, '')].forEach(function (d) {
          document.cookie = name + '=; Max-Age=0; Path=/' + d;
        });
      }
    });
  }

  function apply(choice) {
    write(choice);
    if (bar) bar.hidden = true;
    if (dialog && dialog.open) dialog.close();
    if (choice.analytics) loadAnalytics(); else clearAnalyticsCookies();
  }

  var current = read();
  if (current && current.analytics) loadAnalytics();
  if (!current && bar) bar.hidden = false;

  document.querySelectorAll('[data-cookie-accept]').forEach(function (b) {
    b.addEventListener('click', function () { apply({ analytics: true }); });
  });
  document.querySelectorAll('[data-cookie-necessary]').forEach(function (b) {
    b.addEventListener('click', function () { apply({ analytics: false }); });
  });
  document.querySelectorAll('[data-cookie-settings]').forEach(function (b) {
    b.addEventListener('click', function () {
      var c = read();
      if (form && form.analytics) form.analytics.checked = !!(c && c.analytics);
      if (dialog) dialog.showModal();
    });
  });
  var save = document.querySelector('[data-cookie-save]');
  if (save) save.addEventListener('click', function () {
    apply({ analytics: !!(form && form.analytics && form.analytics.checked) });
  });
})();

// ---------- Accessibility menu ----------
(function () {
  var KEY = 'es_a11y';
  var STEPS = [100, 110, 120, 135, 150];
  var html = document.documentElement;
  var toggle = document.getElementById('a11y-toggle');
  var panel = document.getElementById('a11y-panel');
  if (!toggle || !panel) return;
  var fontVal = document.getElementById('a11y-font-val');

  function load() {
    try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; }
  }
  function save(p) {
    try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) {}
  }
  var prefs = load();
  prefs.font = prefs.font || 0;
  prefs.on = prefs.on || [];

  function render() {
    if (prefs.font) html.setAttribute('data-font', prefs.font); else html.removeAttribute('data-font');
    fontVal.textContent = STEPS[prefs.font] + '%';
    panel.querySelectorAll('[data-a11y]').forEach(function (b) {
      var k = b.getAttribute('data-a11y');
      var active = prefs.on.indexOf(k) !== -1;
      html.classList.toggle('a11y-' + k, active);
      b.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  function open() {
    panel.hidden = false;
    toggle.setAttribute('aria-expanded', 'true');
    var first = panel.querySelector('button');
    if (first) first.focus();
  }
  function close(returnFocus) {
    panel.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
    if (returnFocus) toggle.focus();
  }

  toggle.addEventListener('click', function () { panel.hidden ? open() : close(false); });
  panel.querySelector('[data-a11y-close]').addEventListener('click', function () { close(true); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) close(true); });
  document.addEventListener('click', function (e) {
    if (!panel.hidden && !panel.contains(e.target) && !toggle.contains(e.target)) close(false);
  });

  panel.querySelectorAll('[data-a11y-font]').forEach(function (b) {
    b.addEventListener('click', function () {
      var d = parseInt(b.getAttribute('data-a11y-font'), 10);
      prefs.font = Math.max(0, Math.min(STEPS.length - 1, prefs.font + d));
      save(prefs); render();
    });
  });
  panel.querySelectorAll('[data-a11y]').forEach(function (b) {
    b.addEventListener('click', function () {
      var k = b.getAttribute('data-a11y');
      var i = prefs.on.indexOf(k);
      if (i === -1) prefs.on.push(k); else prefs.on.splice(i, 1);
      save(prefs); render();
    });
  });
  panel.querySelector('[data-a11y-reset]').addEventListener('click', function () {
    prefs = { font: 0, on: [] };
    try { localStorage.removeItem(KEY); } catch (e) {}
    render();
  });

  render();
})();

// ---------- Organizations: the fields beside the heading, one at a time, once through ----------
document.querySelectorAll('.op-word__now').forEach(function (el) {
  var words = el.getAttribute('data-words').split('|');
  var i = 0, over = false;
  function still() {
    return document.documentElement.classList.contains('a11y-still') ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  function finish() { el.textContent = words[words.length - 1]; el.classList.remove('is-off'); clearInterval(timer); }
  var box = el.closest('.op-word');
  box.addEventListener('mouseenter', function () { over = true; }); // the pointer on it holds the word
  box.addEventListener('mouseleave', function () { over = false; });
  var timer = setInterval(function () {
    if (still()) { finish(); return; }
    if (over || document.hidden) return;
    el.classList.add('is-off');
    setTimeout(function () {
      i += 1;
      if (i >= words.length - 1) { finish(); return; }
      el.textContent = words[i];
      el.classList.remove('is-off');
    }, 900);
  }, 3800);
  if (still()) finish();
});

// ---------- Organizations: the lines between the four fields and what they affect ----------
document.querySelectorAll('[data-cmap]').forEach(function (map) {
  var svg = map.querySelector('.cmap__lines');
  var cards = Array.prototype.slice.call(map.querySelectorAll('.cmap__card'));
  var nodes = Array.prototype.slice.call(map.querySelectorAll('.cmap__hub li'));
  var links = [];
  cards.forEach(function (card) {
    card.getAttribute('data-to').trim().split(/\s+/).forEach(function (n) {
      var path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      svg.appendChild(path);
      links.push({ card: card, node: nodes[+n], path: path });
    });
  });
  nodes.forEach(function (node) {
    if (links.filter(function (l) { return l.node === node; }).length > 1) node.classList.add('is-shared');
  });
  map.classList.add('is-drawn');

  function draw() {
    var box = map.getBoundingClientRect();
    if (!nodes[0].offsetParent) return; // the narrow layout has no lines
    cards.forEach(function (card) {
      var c = card.getBoundingClientRect();
      var own = links.filter(function (l) { return l.card === card; });
      own.forEach(function (l, i) {
        var n = l.node.getBoundingClientRect();
        var right = c.left > n.left;
        var x1 = (right ? c.left : c.right) - box.left;
        var x2 = (right ? n.right : n.left) - box.left;
        var y1 = c.top - box.top + c.height / 2 + (i - (own.length - 1) / 2) * 16;
        var y2 = n.top - box.top + n.height / 2;
        var mid = (x1 + x2) / 2;
        l.path.setAttribute('d', 'M' + x1 + ',' + y1 + ' C' + mid + ',' + y1 + ' ' + mid + ',' + y2 + ' ' + x2 + ',' + y2);
      });
    });
  }
  function light(el) {
    [].concat(cards, nodes, links.map(function (l) { return l.path; })).forEach(function (x) { x.classList.remove('is-on'); });
    map.classList.toggle('has-on', !!el);
    if (!el) return;
    el.classList.add('is-on');
    links.forEach(function (l) {
      if (l.card === el || l.node === el) [l.card, l.node, l.path].forEach(function (x) { x.classList.add('is-on'); });
    });
  }
  cards.concat(nodes).forEach(function (el) {
    el.addEventListener('mouseenter', function () { light(el); });
    el.addEventListener('mouseleave', function () { light(null); });
  });
  draw();
  if (window.ResizeObserver) new ResizeObserver(draw).observe(map);
  window.addEventListener('resize', draw);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
});
