/* 推し物件きろく｜オープニング（動画版 v7、v8.1 でゆっくりに）
   動画「推し物件きろく_オープニング」（閉じた本 → 表紙が開く → 鉛筆が書く → 下線 → 鉛筆が戻る）を、
   スクロールした量に合わせて再生位置を進める。止めればその場で止まり、戻せば巻き戻る。自動再生はしない。
   ・スクロールは奪わない（sticky で画面に留めるだけ）。表示値は毎フレーム滑らかに追うので、速いスクロールでも跳ねない。
   ・動画は全コマがキーフレームの H.264（どの位置へ動かしてもすぐ絵が出る）。
   ・画面が縦長なら縦長版（スマホ）、横長なら横長版を使う。向きが変わったら差し替える。
   ・見開きのあと、本が少し上へ引き、下から見出しが現れる（本と見出しは重ならないよう実寸から計算）。
   ・動きを減らす設定：最後のコマの静止画と見出しを最初から表示し、普通にスクロール。JS なしも静止画。
   ・確認用：?t=秒 で動画のその位置、&k=0〜1 で見出しの出具合に固定できる。 */
(function () {
  var hero = document.getElementById('hero');
  var pin = hero && hero.querySelector('.hero-pin');
  var video = document.getElementById('op-video');
  var copy = document.getElementById('hero-copy');
  if (!hero || !pin || !video) return;

  var clamp = function (x) { return Math.max(0, Math.min(1, x)); };
  var ease = function (x) { x = clamp(x); return x * x * (3 - 2 * x); };
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var q = new URLSearchParams(location.search), stillT = q.get('t'), stillK = q.get('k');

  // 動画の中で本（鉛筆を含む）が占める縦の範囲（全コマの外接。実測値）
  var BOOK = { wide: { top: 0.12, bottom: 0.912 }, tall: { top: 0.293, bottom: 0.72 } };
  var SIZE = { wide: [1920, 1080], tall: [1080, 1350] };
  // スクロール量（0〜1）の配分：動画 0〜.78、見出しが現れる .82〜.95、残りは余韻
  // v8.1：動画を最後まで進めるのに約2.3画面分のスクロール（以前は約1画面）。
  var PLAY_END = 0.78, COPY_A = 0.82, COPY_B = 0.95;
  // 速く指を動かしても、動画が元の速さの MAX_RATE 倍を超えて進まない（戻すときも同じ）。余りはあとからふわっと追う。
  var MAX_RATE = 1.5;

  var kind = '', geo = null, duration = 0;

  function pick() {
    var tall = pin.clientHeight > pin.clientWidth * 1.05;
    var k = tall ? 'tall' : 'wide';
    if (k === kind) return;
    kind = k;
    var t = video.currentTime || 0;
    video.poster = video.getAttribute('data-' + k + '-poster');
    if (reduce) return;            // 動きを減らす設定では動画を読み込まず、静止画だけ
    video.src = video.getAttribute('data-' + k);
    video.preload = 'auto';
    video.load();
    video.addEventListener('loadedmetadata', function once() {
      video.removeEventListener('loadedmetadata', once);
      duration = video.duration || 0;
      // iOS では一度だけ再生→停止しておくと、以後 currentTime の変更で絵が更新される
      var p = video.play();
      if (p && p.then) p.then(function () { video.pause(); seek(t, true); }, function () { seek(t, true); });
      else { video.pause(); seek(t, true); }
    });
    geo = null;
  }

  // 本と見出しが重ならない位置・大きさを測る（動画は object-fit: contain）
  function measure() {
    var keep = video.style.transform; video.style.transform = '';
    var vr = video.getBoundingClientRect(), pr = pin.getBoundingClientRect();
    video.style.transform = keep;
    var sz = SIZE[kind || 'wide'], b = BOOK[kind || 'wide'];
    var m = Math.min(vr.width / sz[0], vr.height / sz[1]);
    var contentH = sz[1] * m, contentTop = vr.top - pr.top + (vr.height - contentH) / 2;
    var bookTop = contentTop + b.top * contentH, bookH = (b.bottom - b.top) * contentH;
    var bookCenter = bookTop + bookH / 2, videoCenter = vr.top - pr.top + vr.height / 2;
    var keepC = copy ? copy.style.transform : '';
    if (copy) copy.style.transform = 'none';
    var copyTop = copy ? copy.getBoundingClientRect().top - pr.top : pin.clientHeight;
    if (copy) copy.style.transform = keepC;
    var top = 12, bottom = copyTop - 24, avail = Math.max(80, bottom - top);
    var s = Math.min(1, avail / bookH);
    var target = top + Math.min(avail, bookH * s) / 2 + Math.max(0, (avail - bookH * s) * 0.35);
    // 拡大縮小は動画の中心を原点にするので、本の中心のずれも合わせて補正する
    geo = { s: s, ty: target - (videoCenter + (bookCenter - videoCenter) * s) };
  }

  var lastSeek = -1;
  function seek(sec, force) {
    if (!duration) return;
    sec = Math.max(0, Math.min(duration - 0.04, sec));
    if (!force && Math.abs(sec - lastSeek) < 1 / 60) return;
    lastSeek = sec;
    try { video.currentTime = sec; } catch (e) { /* 読み込み前は無視 */ }
  }

  function apply(u) {
    var t = duration ? (duration - 0.04) * clamp(u / PLAY_END) : 0;
    var k = ease((u - COPY_A) / (COPY_B - COPY_A));
    if (stillT !== null) { t = parseFloat(stillT) || 0; k = stillK !== null ? clamp(parseFloat(stillK) || 0) : 0; }
    seek(t);
    if (!geo) measure();
    var s = 1 - (1 - geo.s) * k;
    video.style.transform = 'translate3d(0,' + (geo.ty * k).toFixed(1) + 'px,0) scale(' + s.toFixed(4) + ')';
    if (copy) copy.style.setProperty('--k', k.toFixed(3));
    hero.classList.toggle('scrolled', u > 0.03);
    hero.classList.toggle('done', k > 0.98);
  }

  if (reduce) {
    hero.classList.add('static');
    pick();
    if (copy) copy.style.setProperty('--k', 1);
    hero.classList.add('done');
    window.addEventListener('resize', pick);
    return;
  }

  var shown = 0, raf = 0, last = 0;
  function progress() {
    var hold = hero.offsetHeight - pin.offsetHeight;
    return hold > 0 ? clamp((window.scrollY || window.pageYOffset) / hold) : 0;
  }
  function frame(now) {
    raf = 0;
    var goal = progress();
    var dt = last ? Math.min(64, now - last) : 16.7; last = now;
    var follow = 1 - Math.pow(1 - 0.10, dt / 16.7);   // 60fps で 1フレーム 10% ずつ追う（やわらかく）
    var step = (goal - shown) * follow;
    // 動画の区間では、1フレームで進める量を「元の速さ × MAX_RATE」までに抑える
    if (duration && shown < PLAY_END + 0.01) {
      var maxStep = MAX_RATE * (PLAY_END / duration) * (dt / 1000);
      step = Math.max(-maxStep, Math.min(maxStep, step));
    }
    shown += step;
    if (Math.abs(goal - shown) < 0.0005) shown = goal;
    apply(shown);
    if (shown !== goal) raf = requestAnimationFrame(frame); else last = 0;
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }

  pick();
  video.addEventListener('loadedmetadata', function () { duration = video.duration || duration; geo = null; apply(shown); });
  video.addEventListener('loadeddata', function () { hero.classList.add('ready'); });
  shown = progress();
  apply(shown);
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(function () { geo = null; apply(shown); });
  window.addEventListener('scroll', kick, { passive: true });
  var rt = 0;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(function () { pick(); geo = null; apply(shown); }, 120);
  });
})();
