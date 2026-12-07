/* 推し物件きろく｜不動産情報ボックスの絞り込み・検索・並べ替え・段階表示
   - データはページ内の #kb-data（公開記事だけ。build.py が書き出す）。
   - カテゴリー（1つ）× タグ（複数・すべて含む／どれかを含む）× キーワード（タイトル・要約・タグ・カテゴリー・本文）。
   - キーワードは全角半角・大文字小文字・ひらがなカタカナの違いを吸収して部分一致。空白で区切ると「すべて含む」。
   - 条件は URL（?cat=&tag=&mode=&q=&sort=）に残るので、共有・戻るでも同じ状態になる。
   - JS が動かないときは、build.py が書いた全件の一覧がそのまま見える。 */
(function () {
  var el = function (id) { return document.getElementById(id); };
  var raw = el('kb-data');
  if (!raw) return;
  var D = JSON.parse(raw.textContent);
  var items = D.items, size = D.size || 9;

  function norm(s) {
    s = String(s || '').normalize ? String(s || '').normalize('NFKC') : String(s || '');
    s = s.toLowerCase().replace(/[ぁ-ゖ]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) + 0x60); });
    return s.replace(/\s+/g, ' ');
  }
  items.forEach(function (a) {
    a._s = norm([a.title, a.summary, a.category, a.tags.join(' '), a.text].join(' '));
  });

  // タグ：多い順（同数は名前順）
  var tagCount = {};
  items.forEach(function (a) { a.tags.forEach(function (t) { tagCount[t] = (tagCount[t] || 0) + 1; }); });
  var tags = Object.keys(tagCount).sort(function (a, b) { return tagCount[b] - tagCount[a] || a.localeCompare(b, 'ja'); });

  var url = new URLSearchParams(location.search);
  var st = {
    cat: D.cats.indexOf(url.get('cat')) >= 0 ? url.get('cat') : '',
    tags: url.getAll('tag').filter(function (t) { return tagCount[t]; }),
    mode: url.get('mode') === 'or' ? 'or' : 'and',
    q: url.get('q') || '',
    sort: url.get('sort') === 'old' ? 'old' : 'new',
    shown: size
  };
  var TAG_LIMIT = 12, tagsOpen = st.tags.some(function (t) { return tags.indexOf(t) >= TAG_LIMIT; });

  function btn(label, n, pressed, onClick, extra) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    if (n !== null) { var s = document.createElement('span'); s.className = 'n'; s.textContent = n; b.appendChild(s); }
    b.setAttribute('aria-pressed', pressed ? 'true' : 'false');
    if (extra) b.className = extra;
    b.addEventListener('click', onClick);
    return b;
  }

  function match(a, ignore) {
    if (ignore !== 'cat' && st.cat && a.category !== st.cat) return false;
    if (ignore !== 'tags' && st.tags.length) {
      var has = st.tags.map(function (t) { return a.tags.indexOf(t) >= 0; });
      if (st.mode === 'and' ? has.indexOf(false) >= 0 : has.indexOf(true) < 0) return false;
    }
    var words = norm(st.q).split(' ').filter(Boolean);
    for (var i = 0; i < words.length; i++) if (a._s.indexOf(words[i]) < 0) return false;
    return true;
  }

  function drawFilters() {
    var cats = el('kb-cats'); cats.innerHTML = '';
    var all = items.filter(function (a) { return match(a, 'cat'); }).length;
    cats.appendChild(btn('すべて', all, !st.cat, function () { st.cat = ''; update(); }));
    D.cats.forEach(function (c) {
      var n = items.filter(function (a) { return a.category === c && match(a, 'cat'); }).length;
      var b = btn(c, n, st.cat === c, function () { st.cat = st.cat === c ? '' : c; update(); });
      if (!n && st.cat !== c) b.disabled = true;
      cats.appendChild(b);
    });
    var box = el('kb-tags'); box.innerHTML = '';
    // カテゴリーやキーワードで絞っているときは、その記事が持つタグだけを出す（選択中のタグは常に出す）
    var scope = {};
    items.forEach(function (a) { if (match(a, 'tags')) a.tags.forEach(function (t) { scope[t] = 1; }); });
    var pool = tags.filter(function (t) { return scope[t] || st.tags.indexOf(t) >= 0; });
    var list = tagsOpen ? pool : pool.slice(0, TAG_LIMIT);
    list.forEach(function (t) {
      var on = st.tags.indexOf(t) >= 0;
      box.appendChild(btn('#' + t, null, on, function () {
        if (on) st.tags.splice(st.tags.indexOf(t), 1); else st.tags.push(t);
        update();
      }));
    });
    if (!pool.length) box.appendChild(document.createTextNode('—'));
    if (pool.length > TAG_LIMIT) {
      box.appendChild(btn(tagsOpen ? '少なく表示' : 'すべてのタグ（' + pool.length + '）', null, false,
        function () { tagsOpen = !tagsOpen; drawFilters(); }, 'more'));
    }
    [].forEach.call(document.querySelectorAll('.kb-mode button'), function (b) {
      b.setAttribute('aria-checked', b.getAttribute('data-mode') === st.mode ? 'true' : 'false');
      b.disabled = st.tags.length < 2;
    });
  }

  function card(a) {
    var li = document.createElement('li'); li.className = 'kcard';
    var link = document.createElement('a'); link.href = 'box-' + a.slug + '.html';
    var meta = document.createElement('p'); meta.className = 'meta';
    var cat = document.createElement('span'); cat.className = 'cat'; cat.textContent = a.category;
    var time = document.createElement('time'); time.dateTime = a.published; time.textContent = a.published.replace(/-/g, '.');
    meta.append(cat, time);
    var h = document.createElement('h3'); h.textContent = a.title;
    var sum = document.createElement('p'); sum.className = 'sum'; sum.textContent = a.summary;
    var tg = document.createElement('p'); tg.className = 'tags';
    a.tags.slice(0, 3).forEach(function (t) { var c = document.createElement('span'); c.className = 'chip'; c.textContent = t; tg.appendChild(c); });
    link.append(meta, h, sum, tg); li.appendChild(link);
    return li;
  }

  function describe(n) {
    var parts = [];
    if (st.cat) parts.push('「' + st.cat + '」');
    if (st.tags.length) parts.push(st.tags.map(function (t) { return '#' + t; }).join(' ') + (st.tags.length > 1 ? (st.mode === 'and' ? '（すべて含む）' : '（どれかを含む）') : ''));
    if (st.q.trim()) parts.push('キーワード「' + st.q.trim() + '」');
    var c = el('kb-count'); c.innerHTML = '';
    var b = document.createElement('b'); b.textContent = n;
    c.append(document.createTextNode(parts.length ? parts.join('・') + 'で ' : ''), b,
      document.createTextNode('件' + (parts.length ? '（全' + items.length + '件中）' : '・新しい記事から')));
    el('kb-clear').disabled = !parts.length;
  }

  function syncUrl() {
    var p = new URLSearchParams();
    if (st.cat) p.set('cat', st.cat);
    st.tags.forEach(function (t) { p.append('tag', t); });
    if (st.tags.length > 1 && st.mode === 'or') p.set('mode', 'or');
    if (st.q.trim()) p.set('q', st.q.trim());
    if (st.sort === 'old') p.set('sort', 'old');
    var s = p.toString();
    try { history.replaceState(null, '', location.pathname + (s ? '?' + s : '')); } catch (err) { /* アプリ内表示などで URL を書き換えられないときは、条件の保存だけ省く */ }
  }

  function update(keepShown) {
    if (!keepShown) st.shown = size;
    drawFilters();
    var hit = items.filter(function (a) { return match(a); }).sort(function (a, b) {
      var d = a.published < b.published ? -1 : a.published > b.published ? 1 : 0;
      return st.sort === 'old' ? d : -d;
    });
    var list = el('kb-list'); list.innerHTML = '';
    hit.slice(0, st.shown).forEach(function (a) { list.appendChild(card(a)); });
    el('kb-empty').hidden = hit.length > 0;
    el('kb-more').hidden = hit.length <= st.shown;
    el('kb-more').textContent = 'もっと見る（残り' + Math.max(0, hit.length - st.shown) + '件）';
    describe(hit.length);
    syncUrl();
  }

  el('kb-tools').hidden = false;
  el('kb-q').value = st.q;
  el('kb-sort').value = st.sort;
  var qt = 0;
  el('kb-q').addEventListener('input', function (ev) { clearTimeout(qt); qt = setTimeout(function () { st.q = ev.target.value; update(); }, 120); });
  el('kb-q').addEventListener('keydown', function (ev) { if (ev.key === 'Enter') ev.target.blur(); });
  el('kb-sort').addEventListener('change', function (ev) { st.sort = ev.target.value; update(); });
  el('kb-clear').addEventListener('click', function () { st.cat = ''; st.tags = []; st.mode = 'and'; st.q = ''; el('kb-q').value = ''; update(); });
  el('kb-more').addEventListener('click', function () { st.shown += size; update(true); });
  [].forEach.call(document.querySelectorAll('.kb-mode button'), function (b) {
    b.addEventListener('click', function () { st.mode = b.getAttribute('data-mode'); update(); });
  });
  update();
})();
