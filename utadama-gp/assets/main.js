/* 歌魂GP2027 公式サイト main.js（外部ライブラリなし） */
(function () {
  'use strict';

  /* =========================================================
     審査員データ（B-08）
     第3回の審査員は未発表（SPEC §7 Q-006）。発表後、下の配列に追加すると
     index.html の #judges-list のプレースホルダが置き換わる。
     例:
     {
       name: '名前',
       role: '歌い手',                       // 肩書き
       bio: '紹介文（出典のある文のみ）',
       x: 'https://x.com/xxxx',              // 無ければ空文字
       images: ['assets/img/judges/xxx-1.jpg', 'assets/img/judges/xxx-2.jpg'] // 1枚目=アイコン、2枚目以降=作品画像（クロスフェード）
     }
     ========================================================= */
  var JUDGES = [];

  var doc = document;
  var root = doc.documentElement;

  /* ---------- ヘッダー: スクロールで背景を付ける / ページトップボタン ---------- */
  var header = doc.getElementById('site-header');
  var toTop = doc.querySelector('.to-top');
  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    if (header) header.classList.toggle('is-scrolled', y > 24);
    if (toTop) toTop.classList.toggle('is-visible', y > 600);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- SP ハンバーガー → 全画面メニュー（B-01） ---------- */
  var menuBtn = doc.querySelector('.menu-btn');
  var menu = menuBtn ? doc.getElementById(menuBtn.getAttribute('aria-controls')) : null;
  // メニュー表示中は背面（main / footer / ページトップボタン）を inert にしてフォーカスを閉じ込める
  var backdrop = Array.prototype.slice.call(doc.querySelectorAll('main, footer, .to-top, .skip-link'));
  function setMenu(open) {
    if (!menuBtn || !menu) return;
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'メニューを閉じる' : 'メニューを開く');
    menu.classList.toggle('is-open', open);
    doc.body.classList.toggle('is-menu-open', open);
    backdrop.forEach(function (el) {
      if (open) el.setAttribute('inert', ''); else el.removeAttribute('inert');
    });
    if (header) header.classList.toggle('is-scrolled', open || (window.scrollY > 24));
    if (open) {
      // visibility が visible になった後でフォーカスを移す
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          var first = menu.querySelector('a');
          if (first) first.focus({ preventScroll: true });
        });
      });
    }
  }
  function focusables() {
    // ヘッダー内（ロゴ・CTA・閉じるボタン）＋メニュー内の操作可能な要素
    return Array.prototype.slice.call(doc.querySelectorAll('#site-header a, #site-header button, #' + menu.id + ' a'))
      .filter(function (el) { return el.offsetParent !== null; });
  }
  if (menuBtn && menu) {
    menuBtn.addEventListener('click', function () {
      setMenu(menuBtn.getAttribute('aria-expanded') !== 'true');
    });
    menu.addEventListener('click', function (e) {
      if (e.target.closest('a')) setMenu(false);
    });
    doc.addEventListener('keydown', function (e) {
      if (menuBtn.getAttribute('aria-expanded') !== 'true') return;
      if (e.key === 'Escape') {
        setMenu(false);
        menuBtn.focus();
      } else if (e.key === 'Tab') {
        var list = focusables();
        if (!list.length) return;
        var first = list[0], last = list[list.length - 1];
        var idx = list.indexOf(doc.activeElement);
        if (e.shiftKey && (doc.activeElement === first || idx === -1)) {
          e.preventDefault(); last.focus();
        } else if (!e.shiftKey && (doc.activeElement === last || idx === -1)) {
          e.preventDefault(); first.focus();
        }
      }
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth >= 1100 && menuBtn.getAttribute('aria-expanded') === 'true') setMenu(false);
    });
  }

  /* ---------- 見出しのスクロールせり上がり ----------
     最初のスクロールの時点で「まだ画面より下にある見出し」だけを隠し、
     画面に入ったらせり上げる。スクロールしない閲覧（印刷・全画面キャプチャ等）では
     何も隠さないので、内容が消えたままになることはない。 */
  var reveals = Array.prototype.slice.call(doc.querySelectorAll('.reveal'));
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reveals.length && 'IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    var arm = function () {
      window.removeEventListener('scroll', arm);
      var vh = window.innerHeight;
      reveals.forEach(function (el) {
        if (el.getBoundingClientRect().top > vh) {
          el.classList.add('is-armed');
          io.observe(el);
        }
      });
    };
    window.addEventListener('scroll', arm, { passive: true });
  }

  /* ---------- 審査員カード描画（B-08） ---------- */
  var judgesList = doc.getElementById('judges-list');
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  if (judgesList && JUDGES.length) {
    judgesList.innerHTML = JUDGES.map(function (j) {
      var imgs = (j.images || []).slice(0, 3).map(function (src, i) {
        return '<img src="' + esc(src) + '" alt="' + (i === 0 ? esc(j.name) : '') + '" loading="lazy">';
      }).join('');
      var x = j.x ? '<a class="judge-card__x" href="' + esc(j.x) + '" target="_blank" rel="noopener">' +
        '<svg class="icon" aria-hidden="true"><use href="#i-x"/></svg>X</a>' : '';
      return '<li class="card judge-card">' +
        '<div class="judge-card__media xfade">' + imgs + '</div>' +
        '<div class="judge-card__body">' +
        '<p class="judge-card__role">' + esc(j.role) + '</p>' +
        '<p class="judge-card__name">' + esc(j.name) + '</p>' +
        '<p class="judge-card__bio">' + esc(j.bio) + '</p>' + x +
        '</div></li>';
    }).join('');
    var note = doc.querySelector('.judges-note');
    if (note) note.remove();
  }

  /* ---------- FAQ カテゴリ絞り込み（B-14） ---------- */
  var filter = doc.querySelector('[data-faq-filter]');
  if (filter) {
    var chips = filter.querySelectorAll('[data-cat]');
    var items = doc.querySelectorAll('.faq-item');
    var empty = doc.querySelector('.faq-empty');
    var apply = function (cat) {
      var shown = 0;
      chips.forEach(function (c) { c.setAttribute('aria-pressed', String(c.dataset.cat === cat)); });
      items.forEach(function (it) {
        var hit = cat === 'all' || it.dataset.cat === cat;
        it.hidden = !hit;
        if (hit) shown++;
      });
      if (empty) empty.hidden = shown > 0;
    };
    chips.forEach(function (c) {
      c.addEventListener('click', function () { apply(c.dataset.cat); });
    });
    // URL の #cat-xxx で初期カテゴリを選べる
    var m = location.hash.match(/^#cat-(\w+)/);
    apply(m && filter.querySelector('[data-cat="' + m[1] + '"]') ? m[1] : 'all');
  }

  root.classList.add('is-ready');
})();
