/* 推し物件記録｜スクロールで立ち上がる演出（トップのみ）
   画面に入った要素に .in を付けて、下からふわりと表示する。
   動きを減らす設定・IntersectionObserver 非対応のときは最初から表示。 */
(function () {
  var items = [].slice.call(document.querySelectorAll('[data-rise]'));
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window)) {
    items.forEach(function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    items.forEach(function (el) { io.observe(el); });
  }
  // 少しでもスクロールしたら、下向きの案内を消す
  var hero = document.getElementById('hero');
  if (hero) {
    var onScroll = function () { hero.classList.toggle('scrolled', window.scrollY > 40); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }
})();
