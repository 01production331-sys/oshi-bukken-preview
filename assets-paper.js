/* 推し物件きろく v13：⑦窓の光 ⑤過去の号の紙の束 ④号数のタイプライター ⑥写真のわずかな奥行き ②情報ボックスの絞り込みをたたむ。
   どれも「動きを減らす」設定では動かさず、文字と導線は最初から見える。 */
(function () {
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var q = new URLSearchParams(location.search);

  /* ⑦ 窓の光（?light=morning|day|evening|night で確認用に固定できる） */
  var picks = document.getElementById('picks');
  if (picks) {
    var h = new Date().getHours();
    var t = q.get('light') || (h >= 5 && h < 11 ? 'morning' : h < 16 ? 'day' : h < 19 ? 'evening' : 'night');
    picks.classList.add('light-' + t);
  }

  /* ⑤ カードスタック：「過去の号」の横に紙の束 */
  var link = picks && picks.querySelector('.issue-meta .text-link');
  if (link) {
    var w = document.createElement('span'); w.className = 'backissue';
    link.parentNode.insertBefore(w, link);
    var s = document.createElement('a'); s.className = 'stack'; s.href = link.getAttribute('href');
    s.setAttribute('aria-hidden', 'true'); s.tabIndex = -1; s.innerHTML = '<i></i><i></i><i></i>';
    w.appendChild(s); w.appendChild(link);
  }

  /* ④ タイプライター：号数を一度だけ */
  var meta = picks && picks.querySelector('.issue-meta > span');
  var once = false; try { once = sessionStorage.getItem('tw-done') === '1'; } catch (e) {}
  if (meta && !reduce && !once && 'IntersectionObserver' in window) {
    var full = meta.textContent;
    meta.classList.add('tw-host', 'typing');
    var tw = document.createElement('span'); tw.className = 'tw-type'; tw.setAttribute('aria-hidden', 'true');
    meta.appendChild(tw);
    var io = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return; io.disconnect();
      var i = 0;
      (function step() {
        i++; tw.textContent = full.slice(0, i);
        if (i < full.length) setTimeout(step, full[i - 1] === '｜' ? 160 : 55);
        else setTimeout(function () { meta.classList.remove('typing'); tw.remove(); try { sessionStorage.setItem('tw-done', '1'); } catch (e) {} }, 500);
      })();
    }, { threshold: 1 });
    io.observe(meta);
  }

  /* ⑥ パララックス：写真だけ ±3px */
  var phs = [].slice.call(document.querySelectorAll('.pick .ph'));
  if (phs.length && !reduce) {
    var ticking = false;
    var upd = function () {
      ticking = false; var vh = innerHeight;
      phs.forEach(function (el) {
        var r = el.parentNode.getBoundingClientRect(), c = r.top + r.height / 2;
        var k = Math.max(-1, Math.min(1, (c - vh / 2) / (vh / 2)));
        el.style.setProperty('--py', (k * 3).toFixed(2) + 'px');
      });
    };
    addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(upd); } }, { passive: true });
    addEventListener('resize', upd); upd();
  }

  /* ② ドロップダウン：情報ボックスの絞り込みをたたむ */
  var tools = document.getElementById('kb-tools');
  if (tools) {
    var search = tools.querySelector('.kb-search');
    var rows = [].slice.call(tools.querySelectorAll('.kb-row'));
    var top = document.createElement('div'); top.className = 'kb-top';
    search.parentNode.insertBefore(top, search); top.appendChild(search);
    var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'kb-toggle';
    btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', 'kb-drawer');
    btn.innerHTML = '絞り込む<span class="n" hidden></span><span class="chev" aria-hidden="true"></span>';
    top.appendChild(btn);
    var drawer = document.createElement('div'); drawer.className = 'kb-drawer'; drawer.id = 'kb-drawer';
    var inner = document.createElement('div'); drawer.appendChild(inner);
    top.parentNode.insertBefore(drawer, top.nextSibling);
    rows.forEach(function (r) { inner.appendChild(r); });
    drawer.inert = true;
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', open); drawer.classList.toggle('open', open); drawer.inert = !open;
    });
    var count = function () {
      var n = tools.querySelectorAll('#kb-tags [aria-pressed=true]').length;
      [].forEach.call(tools.querySelectorAll('#kb-cats [aria-pressed=true]'), function (b) { if (!/^すべて/.test(b.textContent)) n++; });
      var el = btn.querySelector('.n'); el.textContent = n; el.hidden = !n;
    };
    tools.addEventListener('click', function () { setTimeout(count, 0); });
    count();
    /* URL などで条件が入った状態で開いたときは、選んだ条件が見えるように開いておく */
    if (q.get('open') === '1' || btn.querySelector('.n').textContent !== '0') btn.click();
  }
})();
