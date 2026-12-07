/* 推し物件きろく｜スクロールに合わせて立ち上がる演出（トップのみ）
   - 時間では進まない。スクロールした量だけ進み、戻せば戻る。スクロールを止めたり強制したりしない。
   - オープニング（本と鉛筆）のスクロール連動は opening.js が担当する。
   - [data-rise] の要素は、上端が画面下 92% の線に来たところから出はじめ、画面の高さ 45% 分スクロールすると出きる。
     値は --p（0〜1）で渡し、表示側（style.css）が透明度と位置に変える。
   - 物件（.pick）は写真が先、文字（--q）が少し遅れて。横一列に並ぶ PC 幅では左から順にずらす。
   - 指の速いスクロールでも急に出ないよう、表示値は目標値へ毎フレーム少しずつ近づける。
   - 動きを減らす設定・JS 無効のときは、最初からすべて表示（CSS 側で処理）。 */
(function () {
  var items = [].slice.call(document.querySelectorAll('[data-rise]'));
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)');
  var clamp = function (x) { return Math.max(0, Math.min(1, x)); };
  var ease = function (x) { x = clamp(x); return 1 - Math.pow(1 - x, 3); };

  var START = 0.92, SPAN = 0.45, STAGGER = 0.09, TEXT_LAG = 0.35, FOLLOW = 0.14;
  var shown = items.map(function () { return 0; });
  var rowIndex = items.map(function () { return 0; });
  var raf = 0;

  // 同じ高さに並んだ物件（PC 幅の横一列）だけ、並び順で少しずつ遅らせる
  function layout() {
    var tops = {};
    items.forEach(function (el, i) {
      if (!el.classList.contains('pick')) return;
      var t = Math.round(el.getBoundingClientRect().top + window.scrollY);
      tops[t] = (tops[t] || 0);
      rowIndex[i] = tops[t]++;
    });
  }

  function target(el, i, vh) {
    var top = el.getBoundingClientRect().top;
    var start = vh * (START - rowIndex[i] * STAGGER);
    return clamp((start - top) / (vh * SPAN));
  }

  function frame() {
    raf = 0;
    var vh = window.innerHeight, moving = false;
    items.forEach(function (el, i) {
      var goal = target(el, i, vh);
      var v = shown[i] + (goal - shown[i]) * FOLLOW;
      if (Math.abs(goal - v) < 0.002) v = goal; else moving = true;
      shown[i] = v;
      el.style.setProperty('--p', ease(v).toFixed(3));
      if (el.classList.contains('pick')) el.style.setProperty('--q', ease((v - TEXT_LAG) / (1 - TEXT_LAG)).toFixed(3));
    });
    if (moving) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }

  function setAll() { // 動きを減らす設定：演出なしで全部見せる
    items.forEach(function (el) { el.style.setProperty('--p', 1); el.style.setProperty('--q', 1); });
  }

  if (reduce && reduce.matches) {
    setAll();
  }
  else {
    // 再読み込みやリンクで途中から開いたときは、その位置の状態から始める（ゆっくり追わない）
    layout();
    items.forEach(function (el, i) { shown[i] = target(el, i, window.innerHeight); });
    frame();
    window.addEventListener('scroll', kick, { passive: true });
    window.addEventListener('resize', function () { layout(); kick(); });
  }
  if (reduce && reduce.addEventListener) reduce.addEventListener('change', function () { location.reload(); });
})();
