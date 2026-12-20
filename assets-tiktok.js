/* 推し物件きろく v18：TikTokページ
   ・3列の動画グリッド。押すとモーダルで動画を再生する（JSが動かないときは TikTok へのリンクとして開く）。
   ・表紙画像（cover）がない動画は、TikTok の公式 oEmbed から表紙を取りにいく。取れなければ番号の枠のまま。 */
(function () {
  var modal = document.getElementById('tt-modal');
  if (!modal) return;
  var frame = modal.querySelector('.tt-modal-frame');
  var openLink = modal.querySelector('.tt-modal-open');
  var lastFocus = null;

  function open(id, url) {
    lastFocus = document.activeElement;
    frame.innerHTML = '';
    var f = document.createElement('iframe');
    f.src = 'https://www.tiktok.com/player/v1/' + id + '?autoplay=1&rel=0&description=1';
    f.title = 'TikTokの動画';
    f.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture';
    f.setAttribute('allowfullscreen', '');
    frame.appendChild(f);
    openLink.href = url;
    modal.hidden = false;
    document.documentElement.classList.add('tt-lock');
    modal.querySelector('.tt-modal-x').focus();
  }

  function close() {
    modal.hidden = true;
    frame.innerHTML = '';
    document.documentElement.classList.remove('tt-lock');
    if (lastFocus) lastFocus.focus();
  }

  document.addEventListener('click', function (ev) {
    var a = ev.target.closest('a[data-tt-id]');
    if (a) {
      if (ev.metaKey || ev.ctrlKey || ev.shiftKey) return; // 新しいタブで開く操作はそのまま
      ev.preventDefault();
      open(a.getAttribute('data-tt-id'), a.getAttribute('data-tt-url'));
      return;
    }
    if (ev.target.closest('[data-tt-close]')) close();
  });

  document.addEventListener('keydown', function (ev) {
    if (modal.hidden) return;
    if (ev.key === 'Escape') close();
    if (ev.key === 'Tab') { // モーダルの中だけを行き来する
      var items = modal.querySelectorAll('button, a[href], iframe');
      var first = items[0], last = items[items.length - 1];
      if (ev.shiftKey && document.activeElement === first) { ev.preventDefault(); last.focus(); }
      else if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first.focus(); }
    }
  });

  // 表紙がない動画は oEmbed から表紙を取る（失敗しても何もしない）
  if (!window.fetch) return;
  [].forEach.call(document.querySelectorAll('a[data-tt-id]:not([data-tt-cover])'), function (a) {
    fetch('https://www.tiktok.com/oembed?url=' + encodeURIComponent(a.getAttribute('data-tt-url')))
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        if (!j || !/^https:\/\//.test(j.thumbnail_url || '')) return;
        var img = new Image();
        img.alt = ''; img.loading = 'lazy'; img.src = j.thumbnail_url;
        img.onload = function () {
          var ph = a.querySelector('.tt-tile-ph');
          if (ph) a.replaceChild(img, ph); else a.insertBefore(img, a.firstChild);
        };
        if (j.title && !a.querySelector('.tt-tile-cap')) {
          var cap = document.createElement('span');
          cap.className = 'tt-tile-cap'; cap.textContent = j.title.slice(0, 60);
          a.appendChild(cap);
        }
      })
      .catch(function () {});
  });
})();
