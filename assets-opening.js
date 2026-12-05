/* 推し物件記録｜オープニング
   ①閉じた本と鉛筆 → ②鉛筆が浮く → ③背を支点に本が開く → ④鉛筆が書き始める
   → ⑤見開きに「推し物件きろく」と書いて下線 → ⑥鉛筆が右下に戻り、見開きで止まる。
   表紙・左ページ・右ページは同じ輪郭を共有するので、開く途中で本の大きさや形が変わらない。
   ?t=秒 を付けると、その瞬間の静止画で止まる（確認用）。
   再生中もページは普通にスクロールできる（全画面を覆う固定レイヤーは使わない）。 */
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

  var hero = document.getElementById('hero');
  function done(on) { if (hero) hero.classList.toggle('done', on); }

  var raf = 0;
  function play() {
    cancelAnimationFrame(raf);
    done(false);
    var start = performance.now();
    (function tick(now) {
      var t = (now - start) / 1000;
      draw(t);
      if (t < END) raf = requestAnimationFrame(tick); else done(true);
    })(start);
  }

  var still = new URLSearchParams(location.search).get('t');
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  draw(0);
  ready.then(function () {
    measure();
    if (still !== null) { var ts = parseFloat(still) || 0; draw(ts); done(ts >= END); }
    else if (reduce) { draw(END); done(true); }
    else play();
  });
  var again = $('op-again');
  if (again) again.addEventListener('click', function () { if (reduce) { draw(END); done(true); } else play(); });
})();
