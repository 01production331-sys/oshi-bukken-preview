/* 推し物件記録｜オープニング
   ①閉じた本と鉛筆 → ②鉛筆が浮く → ③背を支点に本が開く → ④鉛筆が書き始める
   → ⑤見開きに「推し物件きろく」と書いて下線 → ⑥鉛筆が右下に戻り、見開きで止まる。
   表紙・左ページ・右ページは同じ輪郭を共有するので、開く途中で本の大きさや形が変わらない。
   v4：時間で自動再生せず、スクロールした量で進む。止めればその場で止まり、戻せば巻き戻る。
   見開きのあと、本が少し上へ引き、中からコピーが現れる。そのまま5選へ流れる。
   ・スクロールは奪わない（sticky で画面に留めるだけ）。速いスクロールでも跳ねないよう、表示値は毎フレーム滑らかに追う。
   ・動きを減らす設定：最初から見開き＋コピーの完成形。留めずに普通にスクロール。
   ・?t=秒（0〜7.6）と &k=0〜1（コピーの出具合）で、その瞬間の静止画にできる（確認用）。 */
(function () {
  var svg = document.getElementById('opening');
  if (!svg) return;
  var $ = function (id) { return document.getElementById(id); };
  var clamp = function (x) { return Math.max(0, Math.min(1, x)); };
  var mix = function (a, b, k) { return a + (b - a) * k; };
  var ease = function (x) { x = clamp(x); return x * x * (3 - 2 * x); };
  var phase = function (t, a, b) { return ease((t - a) / (b - a)); };

  var S = 0.5;                       // ロゴ座標 → 画面座標
  var TOP = 70;
  var W = (1008 - 256) * S;          // 本の幅（376）
  var CLOSED = 550 - W / 2;          // 閉じた本の背の位置（中央寄せ）
  var TIP = { x: (786 - 256) * S, y: TOP + (1140 - 131) * S }; // 鉛筆の芯（背からの相対x）
  var END = 7.6;

  var book = $('op-book'), leaf = $('op-leaf'), out = $('op-out'), inn = $('op-in');
  var pencil = $('op-pencil');
  var words = $('op-words'), reveal = $('op-reveal'), rule = $('op-rule');
  var ruleLen = rule.getTotalLength();
  var box = null;

  function measure() {
    try { box = $('op-title').getBBox(); } catch (e) { box = null; }
    if (!box || !box.width) box = { x: 340, y: 250, width: 420, height: 60 };
    // 下線は実際の文字幅に合わせて引き直す（端末のフォント差を吸収）
    var a = box.x - 6, b = box.x + box.width + 6, yb = box.y + box.height + 10;
    rule.setAttribute('d', 'M' + a + ' ' + (yb + 4) + ' Q' + (a + b) / 2 + ' ' + (yb - 12) + ' ' + b + ' ' + (yb - 2));
    ruleLen = rule.getTotalLength();
    rule.setAttribute('stroke-dasharray', ruleLen);
  }

  function draw(t) {
    if (!box) measure();
    // ③ 本が開く：背を支点に表紙が左へ倒れ、同時に本全体が中央へ寄る
    var open = phase(t, 1.35, 3.0), ang = Math.PI * open;
    var hinge = mix(CLOSED, 550, open), c = Math.cos(ang), s = Math.sin(ang);
    book.setAttribute('transform', 'translate(' + hinge.toFixed(2) + ' ' + TOP + ')');
    leaf.setAttribute('transform', 'matrix(' + c.toFixed(4) + ' ' + (-0.07 * s).toFixed(4) + ' 0 1 0 0)');
    out.style.display = c >= 0 ? '' : 'none';
    inn.style.display = c < 0 ? '' : 'none';

    // ④⑤ 文字と下線
    var write = phase(t, 3.75, 5.55), under = phase(t, 5.95, 6.65);
    var x0 = box.x - 4, x1 = box.x + box.width + 4;
    reveal.setAttribute('x', x0);
    reveal.setAttribute('width', Math.max(0, (x1 - x0) * write));
    words.style.opacity = t >= 3.75 ? 1 : 0;
    rule.setAttribute('stroke-dashoffset', (ruleLen * (1 - under)).toFixed(2));

    // 鉛筆の芯の位置
    var rest0 = { x: CLOSED + TIP.x, y: TIP.y };
    var rest1 = { x: 550 + TIP.x, y: TIP.y };
    var x = rest0.x, y = rest0.y;
    function move(a, b, X, Y, arc) {
      var k = phase(t, a, b);
      x = mix(x, X, k); y = mix(y, Y, k) - (arc || 0) * Math.sin(Math.PI * k);
    }
    move(0.45, 1.35, 830, 250, 26);                 // ② そっと浮く
    var bob = t > 1.35 && t < 3.0 ? Math.sin((t - 1.35) * 3.2) * 4 : 0; y += bob;
    move(3.0, 3.75, x0, box.y + box.height * 0.6, 40); // 書き始めの位置へ
    if (t >= 3.75) {
      x = mix(x0, x1, write);
      y = box.y + box.height * 0.6 - 10 * Math.pow(Math.sin(14 * Math.PI * write), 2);
    }
    var p0 = rule.getPointAtLength(0);
    move(5.55, 5.95, p0.x, p0.y, 30);
    if (t >= 5.95) { var p = rule.getPointAtLength(ruleLen * under); x = p.x; y = p.y; }
    move(6.65, 7.4, rest1.x, rest1.y, 24);           // ⑥ 右下へ戻る

    var lift = phase(t, 0.45, 1.35) - phase(t, 6.65, 7.4);
    var tilt = -8 * phase(t, 0.45, 1.35) + 8 * phase(t, 3.0, 3.75);
    var sc = 1 + 0.04 * lift;
    pencil.setAttribute('transform', 'translate(' + x.toFixed(2) + ' ' + y.toFixed(2) + ') rotate(' + tilt.toFixed(2) + ') scale(' + sc.toFixed(3) + ')');
  }

  var hero = $('hero'), pin = hero && hero.querySelector('.hero-pin');
  var copy = $('hero-copy'), stage = $('stage');
  if (!hero || !pin) return;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var q = new URLSearchParams(location.search), stillT = q.get('t'), stillK = q.get('k');

  // スクロール量（0〜1）の配分：開く〜書く〜鉛筆が戻るまで 0〜.68、コピーが現れる .72〜.92、残りは余韻
  var OPEN_END = 0.68, COPY_A = 0.72, COPY_B = 0.92;
  var geo = null;

  // 本（SVG の描画範囲）とコピーが重ならない位置・大きさを測る
  function measure2() {
    var keep = svg.style.transform; svg.style.transform = '';
    var ph = pin.clientHeight, sv = svg.getBoundingClientRect(), pr = pin.getBoundingClientRect();
    svg.style.transform = keep;
    var m = Math.min(sv.width / 890, sv.height / 574), ch = 574 * m * 1.04;
    var center = sv.top - pr.top + sv.height / 2;
    // コピーの実際の上端（下の余白・案内の高さも含めて）から逆算し、本と鉛筆が文字に重ならない範囲を決める
    var keepC = copy ? copy.style.transform : '';
    if (copy) copy.style.transform = 'none';
    var copyTop = copy ? copy.getBoundingClientRect().top - pr.top : ph;
    if (copy) copy.style.transform = keepC;
    var top = 12, bottom = copyTop - 24;
    var avail = Math.max(80, bottom - top);
    var s = Math.min(1, avail / ch);
    var target = top + Math.min(avail, ch * s) / 2 + Math.max(0, (avail - ch * s) * 0.35);
    // 閉じた本は、画面の高さに余裕があるとき（スマホ・タブレット縦）だけ少し大きく見せ、開くにつれて引く
    var z0 = Math.max(1, Math.min(1.35, sv.height / (ch * 0.95)));
    geo = { s: s, ty: target - center, z0: z0 };
  }

  function apply(u) {
    var t = END * clamp(u / OPEN_END);
    var k = ease((u - COPY_A) / (COPY_B - COPY_A));
    if (stillT !== null) { t = parseFloat(stillT) || 0; k = stillK !== null ? clamp(parseFloat(stillK) || 0) : (t >= END ? 1 : 0); }
    draw(t);
    if (!geo) measure2();
    var zoom = 1 + (geo.z0 - 1) * (1 - phase(t, 0.15, 1.2));   // 鉛筆が浮ききる前に戻す（右端で切れない）
    var s = zoom * (1 - (1 - geo.s) * k);
    svg.style.transform = 'translate3d(0,' + (geo.ty * k).toFixed(1) + 'px,0) scale(' + s.toFixed(4) + ')';
    if (copy) copy.style.setProperty('--k', k.toFixed(3));
    hero.classList.toggle('scrolled', u > 0.03);
    hero.classList.toggle('done', k > 0.98);
  }

  if (reduce) {
    hero.classList.add('static');
    var settle = function () { geo = null; draw(END); svg.style.transform = ''; if (copy) copy.style.setProperty('--k', 1); hero.classList.add('done'); };
    (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(function () { measure(); settle(); });
    settle();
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
    var follow = 1 - Math.pow(1 - 0.16, dt / 16.7);   // 60fps で 1フレーム 16% ずつ追う
    shown += (goal - shown) * follow;
    if (Math.abs(goal - shown) < 0.0005) shown = goal;
    apply(shown);
    if (shown !== goal) raf = requestAnimationFrame(frame); else last = 0;
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }

  var ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  shown = progress();
  apply(shown);
  ready.then(function () { measure(); geo = null; apply(shown); });
  window.addEventListener('scroll', kick, { passive: true });
  var rt = 0;
  window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { geo = null; apply(shown); }, 120); });
})();
