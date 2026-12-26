/* AGWOLF // 小夜的小站 — 交互脚本（无依赖） */
(function () {
  'use strict';

  var root = document.documentElement;

  /* ---------- 主题切换 ---------- */
  function isDark() {
    return root.getAttribute('data-theme') === 'dark';
  }

  function updateThemeButton() {
    var btn = document.getElementById('themeToggle');
    if (!btn) return;
    var dark = isDark();
    btn.textContent = dark ? '☀ 亮色' : '☾ 暗色';
    btn.setAttribute('aria-label', dark ? '切换到亮色主题' : '切换到暗色主题');
    btn.setAttribute('aria-pressed', dark ? 'true' : 'false');
  }

  var themeToggle = document.getElementById('themeToggle');
  if (themeToggle) {
    themeToggle.addEventListener('click', function () {
      var next = isDark() ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try {
        localStorage.setItem('agwolf-theme', next);
      } catch (e) { /* 隐私模式下忽略 */ }
      updateThemeButton();
    });
  }
  updateThemeButton();

  /* ---------- 移动端菜单 ---------- */
  var nav = document.getElementById('menu');
  var menuToggle = document.getElementById('menuToggle');

  if (nav && menuToggle) {
    function setMenu(open) {
      nav.classList.toggle('open', open);
      menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      menuToggle.setAttribute('aria-label', open ? '关闭菜单' : '打开菜单');
      menuToggle.textContent = open ? '✕' : '☰';
    }

    menuToggle.addEventListener('click', function (e) {
      e.stopPropagation();
      setMenu(!nav.classList.contains('open'));
    });

    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) setMenu(false);
    });

    document.addEventListener('click', function (e) {
      if (nav.classList.contains('open') && !nav.contains(e.target) && !menuToggle.contains(e.target)) {
        setMenu(false);
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setMenu(false);
    });
  }

  /* ---------- 代码块一键复制 ---------- */
  var blocks = document.querySelectorAll('.article-body pre');
  Array.prototype.forEach.call(blocks, function (pre) {
    var code = pre.querySelector('code');
    if (!code) return;

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'copy-btn';
    btn.textContent = '复制';
    btn.setAttribute('aria-label', '复制代码');

    function markCopied() {
      btn.textContent = '已复制 ✓';
      setTimeout(function () {
        btn.textContent = '复制';
      }, 1600);
    }

    function fallbackCopy(text) {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        markCopied();
      } catch (e) { /* 忽略 */ }
      document.body.removeChild(ta);
    }

    btn.addEventListener('click', function () {
      var text = code.innerText;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(markCopied, function () {
          fallbackCopy(text);
        });
      } else {
        fallbackCopy(text);
      }
    });

    pre.appendChild(btn);
  });
})();
