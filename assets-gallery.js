/* 推し物件きろく｜写真ギャラリー（v25）
   ・スマホは横スワイプ（scroll-snap）。何枚目かを「1 / 3」で表示。
   ・実写真は押すと拡大表示（前後・Esc・左右キー・スワイプで移動）。差し替え枠は拡大しない。 */
(function () {
  document.querySelectorAll('[data-gallery]').forEach(function (g) {
    var track = g.querySelector('.g-track'), now = g.querySelector('.g-now');
    var items = track ? track.children : [];
    if (track && now) {
      track.addEventListener('scroll', function () {
        var i = Math.round(track.scrollLeft / Math.max(1, track.clientWidth * 0.86));
        now.textContent = Math.min(items.length, i + 1);
      }, { passive: true });
    }
    var btns = [].slice.call(g.querySelectorAll('.g-zoom'));
    if (!btns.length) return;
    var srcs = btns.map(function (b) { var im = b.querySelector('img'); return { src: im.currentSrc || im.src, alt: im.alt }; });
    var dlg = document.createElement('dialog');
    dlg.className = 'lb';
    dlg.setAttribute('aria-label', '写真の拡大表示');
    dlg.innerHTML = '<figure class="lb-fig"><img alt=""><figcaption class="lb-cap"></figcaption></figure>' +
      '<button type="button" class="lb-x" aria-label="閉じる">×</button>' +
      (srcs.length > 1 ? '<button type="button" class="lb-prev" aria-label="前の写真">‹</button><button type="button" class="lb-next" aria-label="次の写真">›</button>' : '');
    document.body.appendChild(dlg);
    var img = dlg.querySelector('img'), cap = dlg.querySelector('.lb-cap'), cur = 0, opener = null;
    function show(i) {
      cur = (i + srcs.length) % srcs.length;
      img.src = srcs[cur].src; img.alt = srcs[cur].alt;
      cap.textContent = (cur + 1) + ' / ' + srcs.length + (srcs[cur].alt ? '　' + srcs[cur].alt : '');
    }
    function open(i, b) {
      opener = b; show(i);
      if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
      document.documentElement.classList.add('lb-lock');
    }
    function close() { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); }
    dlg.addEventListener('close', function () { document.documentElement.classList.remove('lb-lock'); if (opener) opener.focus(); });
    btns.forEach(function (b, i) { b.addEventListener('click', function () { open(i, b); }); });
    dlg.querySelector('.lb-x').addEventListener('click', close);
    var pv = dlg.querySelector('.lb-prev'), nx = dlg.querySelector('.lb-next');
    if (pv) pv.addEventListener('click', function () { show(cur - 1); });
    if (nx) nx.addEventListener('click', function () { show(cur + 1); });
    dlg.addEventListener('click', function (ev) { if (ev.target === dlg) close(); });
    dlg.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowLeft') show(cur - 1);
      if (ev.key === 'ArrowRight') show(cur + 1);
    });
    var x0 = null;
    dlg.addEventListener('touchstart', function (ev) { x0 = ev.touches[0].clientX; }, { passive: true });
    dlg.addEventListener('touchend', function (ev) {
      if (x0 === null) return;
      var dx = ev.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 40 && srcs.length > 1) show(cur + (dx < 0 ? 1 : -1));
    });
  });
})();
