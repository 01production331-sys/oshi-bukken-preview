/* 推し物件きろく｜アクセス解析（v25）
   site.json の ga4_id があるときだけ、この script が読み込まれる。
   送るのは「ページの種類」「押したボタンの種類と置き場所」だけ。相談ページに入力した内容・相談文は送らない。
   イベント：line_click（LINEボタン）、consult_copy（文面をコピー）、consult_generate（相談文を作り始めた：1ページ1回）
   ※ line_click は「LINEを開いた回数」であって、実際の相談件数ではない（実際の相談は営業成果の表で数える）。 */
(function () {
  var me = document.currentScript, id = me && me.getAttribute('data-ga');
  if (!id || !/^G-[A-Z0-9]{4,16}$/.test(id)) return;
  var pageType = me.getAttribute('data-page-type') || 'other';
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = gtag;
  var s = document.createElement('script');
  s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
  document.head.appendChild(s);
  gtag('js', new Date());
  // 相談ページは URL に ref（掲載番号）が付くが、個人情報ではない。それ以外のクエリは送らない。
  var u = new URL(location.href), keep = new URLSearchParams();
  ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'ref', 'type'].forEach(function (k) { if (u.searchParams.get(k)) keep.set(k, u.searchParams.get(k)); });
  var loc = u.origin + u.pathname + (keep.toString() ? '?' + keep.toString() : '');
  gtag('config', id, { page_location: loc, content_group: pageType, allow_google_signals: false });
  document.addEventListener('click', function (ev) {
    var el = ev.target.closest && ev.target.closest('[data-ev]');
    if (!el) return;
    gtag('event', el.getAttribute('data-ev'), { place: el.getAttribute('data-ev-place') || '', page_type: pageType });
  });
  var form = document.getElementById('consult-form'), sent = false;
  if (form) form.addEventListener('change', function () {
    if (sent) return; sent = true;
    gtag('event', 'consult_generate', { page_type: pageType });
  });
})();
