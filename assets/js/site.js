(function () {
  var doc = document, root = doc.documentElement;

  // 1. Unscramble the page text. Automated browsers are left with the notice.
  function clear(v, k) {
    var raw = atob(v), out = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) { k = (k * 16807) % 2147483647; out[i] = raw.charCodeAt(i) ^ (k & 255); }
    return new TextDecoder().decode(out);
  }
  var veil = doc.getElementById('veil');
  var person = !navigator.webdriver && !/bot|crawl|spider|scrap|headless/i.test(navigator.userAgent.replace(/googlebot|bingbot/gi, ''));
  if (veil && person) {
    var box = doc.createElement('template');
    box.innerHTML = clear(veil.dataset.v, +veil.dataset.k);
    veil.replaceWith(box.content);
    if (location.hash) { var to = doc.getElementById(decodeURIComponent(location.hash.slice(1))); if (to) to.scrollIntoView(); }
  }

  // 2. Light and dark
  doc.getElementById('flip').addEventListener('click', function () {
    var next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch (e) {}
  });

  // 3. Search. The index loads the first time someone uses the box.
  var form = doc.querySelector('.find'), field = form.querySelector('input'), panel = form.querySelector('.found'), note = panel.querySelector('p'), list = panel.querySelector('ul'), index;
  function plain(s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  function load() {
    if (!index) index = fetch(form.dataset.index).then(function (r) { return r.json(); }).then(function (j) {
      if (j.v) j = person ? JSON.parse(clear(j.v, j.k)) : [];
      return j.filter(Boolean).map(function (e) { e.x = e.x.normalize('NFC'); e.pt = plain(e.t); e.px = plain(e.x); return e; });
    }).catch(function (e) { index = null; throw e; });
    return index;
  }
  function marked(el, text, words) {
    var low = plain(text), at = -1, w = '';
    words.forEach(function (x) { var p = low.indexOf(x); if (p > -1 && (at < 0 || p < at)) { at = p; w = x; } });
    if (at < 0 || low.length !== text.length) { el.textContent = text; return; }
    var m = doc.createElement('mark'); m.textContent = text.slice(at, at + w.length);
    el.append(text.slice(0, at), m, text.slice(at + w.length));
  }
  function search() {
    var words = plain(field.value).split(/\s+/).filter(Boolean);
    form.parentNode.classList.toggle('finding', words.length > 0);
    if (!words.length) { panel.hidden = true; return; }
    load().then(function (all) {
      if (plain(field.value).split(/\s+/).filter(Boolean).join(' ') !== words.join(' ')) return;
      var hits = all.map(function (e) {
        var n = 0;
        for (var i = 0; i < words.length; i++) { if (e.pt.indexOf(words[i]) > -1) n += 5; else if (e.px.indexOf(words[i]) > -1) n += 1; else return null; }
        return { e: e, n: n };
      }).filter(Boolean).sort(function (a, b) { return b.n - a.n; });
      note.textContent = hits.length ? hits.length + (hits.length === 1 ? ' result' : ' results') : 'Nothing found';
      list.replaceChildren.apply(list, hits.slice(0, 8).map(function (h) {
        var li = doc.createElement('li'), a = doc.createElement('a'), t = doc.createElement('b'), s = doc.createElement('small');
        a.href = h.e.u; marked(t, h.e.t, words);
        var spot = Math.min.apply(null, words.map(function (w) { var p = h.e.px.indexOf(w); return p < 0 ? 1e9 : p; }));
        if (spot < 1e9) { var from = Math.max(0, h.e.x.lastIndexOf(' ', Math.max(0, spot - 20)) + 1); marked(s, (from ? '...' : '') + h.e.x.slice(from, from + 90).replace(h.e.x.length > from + 90 ? /\s+\S*$/ : /$^/, ''), words); }
        else s.textContent = h.e.s;
        a.append(t, s); li.append(a); return li;
      }));
      panel.hidden = false;
    }).catch(function () { note.textContent = 'Search could not load'; list.replaceChildren(); panel.hidden = false; });
  }
  function close() { field.value = ''; search(); }
  field.addEventListener('focus', function () { load().catch(function () {}); });
  field.addEventListener('input', search);
  form.addEventListener('submit', function (e) { e.preventDefault(); var a = list.querySelector('a'); if (!panel.hidden && a) a.click(); });
  form.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { close(); field.focus(); return; }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    var stops = [field].concat([].slice.call(list.querySelectorAll('a'))), to = stops[stops.indexOf(doc.activeElement) + (e.key === 'ArrowDown' ? 1 : -1)];
    e.preventDefault(); if (to) to.focus();
  });
  list.addEventListener('click', function (e) { if (e.target.closest('a')) setTimeout(close, 0); });
  doc.addEventListener('click', function (e) { if (!form.contains(e.target)) { panel.hidden = true; form.parentNode.classList.remove('finding'); } });

  // 4. Photodump: click to enlarge, arrows to move, Esc to close
  var shots = [].slice.call(doc.querySelectorAll('.shot'));
  if (!shots.length) return;
  var at = 0, big = doc.createElement('dialog'), img = doc.createElement('img'), cap = doc.createElement('p');
  big.className = 'big'; big.append(img, cap); doc.body.append(big);
  big.setAttribute('aria-label', 'Enlarged photo');
  function show(n) { at = (n + shots.length) % shots.length; var s = shots[at].querySelector('img'); img.src = s.src; img.alt = s.alt; cap.textContent = s.alt; }
  shots.forEach(function (b, n) { b.addEventListener('click', function () { show(n); big.showModal(); }); });
  big.addEventListener('click', function () { big.close(); });
  big.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') show(at + 1); if (e.key === 'ArrowLeft') show(at - 1); });
})();
