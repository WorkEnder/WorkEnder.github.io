/* WorkEnder · agwolf.top — 扫雷（16 × 30），支持多雷 / 负雷 / 未知雷数变体，纯 JavaScript，无依赖 */
(function () {
  'use strict';

  var ROWS = 16;
  var COLS = 30;
  var DEFAULT_MINES = 99;
  var TOTAL_CELLS = ROWS * COLS;
  var GARBAGE_SYMBOLS = '#%&?@!';
  var GARBAGE_CHARS = '0123456789#%&?@!';

  var boardEl = document.getElementById('msBoard');
  var stageEl = document.getElementById('msStage');
  var mineEl = document.getElementById('msMineCount');
  var timeEl = document.getElementById('msTime');
  var faceEl = document.getElementById('msFace');
  var overlayEl = document.getElementById('msOverlay');
  var resultTextEl = document.getElementById('msResultText');
  var resultEmojiEl = document.getElementById('msResultEmoji');
  var againBtn = document.getElementById('msAgain');
  var backEl = document.getElementById('msBack');
  var quitBtn = document.getElementById('msQuit');
  var startBtn = document.getElementById('msStart');
  var boardWrapEl = document.getElementById('msBoardWrap');
  var flagToggleEl = document.getElementById('msFlagToggle');

  if (!boardEl || !stageEl) return;

  var FACE_SMILE = '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="14" fill="#ffd93b" stroke="#1b1b1b" stroke-width="2"/><circle cx="11" cy="12.5" r="1.8" fill="#1b1b1b"/><circle cx="21" cy="12.5" r="1.8" fill="#1b1b1b"/><path d="M9.5 19.5c1.6 3.2 4 4.8 6.5 4.8s4.9-1.6 6.5-4.8" fill="none" stroke="#1b1b1b" stroke-width="2" stroke-linecap="round"/></svg>';
  var FACE_WIN = '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="14" fill="#ffd93b" stroke="#1b1b1b" stroke-width="2"/><rect x="6.5" y="10" width="8" height="5" rx="1.5" fill="#1b1b1b"/><rect x="17.5" y="10" width="8" height="5" rx="1.5" fill="#1b1b1b"/><path d="M14.5 12.5h3" stroke="#1b1b1b" stroke-width="2"/><path d="M9.5 19.5c1.6 3.2 4 4.8 6.5 4.8s4.9-1.6 6.5-4.8" fill="none" stroke="#1b1b1b" stroke-width="2" stroke-linecap="round"/></svg>';
  var FACE_LOSE = '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="14" fill="#ffd93b" stroke="#1b1b1b" stroke-width="2"/><path d="M8.5 9.5l5 5m0-5l-5 5" stroke="#1b1b1b" stroke-width="2" stroke-linecap="round"/><path d="M18.5 9.5l5 5m0-5l-5 5" stroke="#1b1b1b" stroke-width="2" stroke-linecap="round"/><path d="M10 24c1.8-2.6 4-3.8 6-3.8s4.2 1.2 6 3.8" fill="none" stroke="#1b1b1b" stroke-width="2" stroke-linecap="round"/></svg>';

  var grid = [];
  var els = [];
  var state = {
    placed: false,
    over: false,
    won: false,
    flags: 0,
    revealedCount: 0,
    seconds: 0,
    timerId: null,
    gibbleId: null,
    totalMines: DEFAULT_MINES,
    mineCells: 0,
    hitCount: 0,
    simple: true,
    flagType: 'pos',
    maxPosFlags: 1,
    maxNegFlags: 0,
    options: { m2: false, m3: false, n1: false, n2: false, n3: false, unknown: false, segCount: false, segLongest: false }
  };
  var chosenOptions = { m2: false, m3: false, n1: false, n2: false, n3: false, unknown: false, segCount: false, segLongest: false };
  var longPressTimer = null;
  var longPressFired = false;
  var touchState = null;
  var scrollX = 0;
  var maxScroll = 0;

  /* 乱码计数器使用独立随机源，避免影响布雷 */
  var gibbleState = (Date.now() & 0x7fffffff) || 1;
  function gibbleRand() {
    gibbleState = (gibbleState * 1103515245 + 12345) & 0x7fffffff;
    return gibbleState / 0x80000000;
  }
  function gibberish() {
    return GARBAGE_SYMBOLS.charAt(Math.floor(gibbleRand() * GARBAGE_SYMBOLS.length)) +
      GARBAGE_CHARS.charAt(Math.floor(gibbleRand() * GARBAGE_CHARS.length)) +
      GARBAGE_CHARS.charAt(Math.floor(gibbleRand() * GARBAGE_CHARS.length));
  }

  /* ---------- 规则选项 ---------- */
  function readChecked(id) {
    var el = document.getElementById(id);
    return !!(el && el.checked);
  }
  function readOptions() {
    chosenOptions = {
      m2: readChecked('optM2'),
      m3: readChecked('optM3'),
      n1: readChecked('optN1'),
      n2: readChecked('optN2'),
      n3: readChecked('optN3'),
      unknown: readChecked('optUnknown'),
      segCount: readChecked('optSegCount'),
      segLongest: readChecked('optSegLongest')
    };
  }
  function updateMineInfo() {
    var info = document.getElementById('msMineInfo');
    var unk = document.getElementById('optUnknown');
    if (info) info.textContent = (unk && unk.checked) ? '90–109（随机）' : String(DEFAULT_MINES);
  }
  (function bindOptionUI() {
    var ids = ['optM2', 'optM3', 'optN1', 'optN2', 'optN3', 'optUnknown'];
    for (var i = 0; i < ids.length; i++) {
      var el = document.getElementById(ids[i]);
      if (el) el.addEventListener('change', updateMineInfo);
    }
    var segIds = ['optSegCount', 'optSegLongest'];
    for (var j = 0; j < segIds.length; j++) {
      var segEl = document.getElementById(segIds[j]);
      if (segEl) segEl.addEventListener('change', syncSegOptions);
    }
    syncSegOptions();
    updateMineInfo();
  })();

  // 连续选项生效时，多雷 / 负雷直接禁用并自动取消勾选
  function syncSegOptions() {
    var seg = readChecked('optSegCount') || readChecked('optSegLongest');
    var ids = ['optM2', 'optM3', 'optN1', 'optN2', 'optN3'];
    for (var i = 0; i < ids.length; i++) {
      var el = document.getElementById(ids[i]);
      if (!el) continue;
      if (seg) el.checked = false;
      el.disabled = seg;
      var label = el.closest ? el.closest('label') : null;
      if (label) label.classList.toggle('opt-off', seg);
      var row = el.closest ? el.closest('.ms-opt-row') : null;
      if (row) {
        var rowLabel = row.querySelector('.ms-opt-label');
        if (rowLabel) rowLabel.classList.toggle('opt-off', seg);
      }
    }
  }

  function isSimple(opts) {
    return !(opts.m2 || opts.m3 || opts.n1 || opts.n2 || opts.n3 || opts.segCount || opts.segLongest);
  }

  function computeMaxPosFlags(opts) {
    var max = 1;
    if (opts.m2) max = Math.max(max, 2);
    if (opts.m3) max = Math.max(max, 3);
    return max;
  }

  function computeMaxNegFlags(opts) {
    var max = 0;
    if (opts.n1) max = Math.max(max, 1);
    if (opts.n2) max = Math.max(max, 2);
    if (opts.n3) max = Math.max(max, 3);
    return max;
  }

  function hasNegativeOptions(opts) {
    return !!(opts.n1 || opts.n2 || opts.n3);
  }

  function pickMineValue(opts) {
    var specials = [];
    if (opts.m2) specials.push(2);
    if (opts.m3) specials.push(3);
    if (opts.n1) specials.push(-1);
    if (opts.n2) specials.push(-2);
    if (opts.n3) specials.push(-3);
    if (!specials.length) return 1;
    if (Math.random() < 0.35) return specials[Math.floor(Math.random() * specials.length)];
    return 1;
  }

  function updateFlagTypeUI() {
    if (!flagToggleEl) return;
    flagToggleEl.hidden = !hasNegativeOptions(state.options);
    var neg = state.flagType === 'neg';
    flagToggleEl.textContent = neg ? '负旗' : '正旗';
    flagToggleEl.classList.toggle('neg-mode', neg);
    flagToggleEl.title = '点击切换标记模式（当前：' + (neg ? '负旗' : '正旗') + '）';
    flagToggleEl.setAttribute('aria-label', '标记模式：' + (neg ? '负旗' : '正旗') + '，点击切换');
  }

  function pickTotalMines(opts) {
    if (opts.unknown) return 90 + Math.floor(Math.random() * 20);
    return DEFAULT_MINES;
  }

  /* ---------- 初始化棋盘 DOM ---------- */
  function buildBoard() {
    var frag = document.createDocumentFragment();
    for (var r = 0; r < ROWS; r++) {
      var rowEls = [];
      for (var c = 0; c < COLS; c++) {
        var cell = { el: document.createElement('div'), r: r, c: c };
        cell.el.className = 'ms-cell';
        cell.el.dataset.r = String(r);
        cell.el.dataset.c = String(c);
        cell.el.setAttribute('role', 'gridcell');
        frag.appendChild(cell.el);
        rowEls.push(cell);
      }
      els.push(rowEls);
    }
    boardEl.appendChild(frag);

    for (var rr = 0; rr < ROWS; rr++) {
      var row = [];
      for (var cc = 0; cc < COLS; cc++) {
        row.push({ mine: 0, revealed: false, flagCount: 0, flagType: null, hit: false, adj: 0, segLen: 0, hasAdjMine: false });
      }
      grid.push(row);
    }
  }

  function pad3(n) {
    if (n < 0) return '-' + String(Math.min(99, Math.abs(n))).padStart(2, '0');
    return String(Math.min(999, n)).padStart(3, '0');
  }

  function updateCounters() {
    mineEl.textContent = state.options.unknown ? gibberish() : pad3(state.totalMines - state.flags);
    timeEl.textContent = pad3(state.seconds);
  }

  function clueClass(n) {
    if (n >= 1 && n <= 8) return ' n' + n;
    // 个位数的 9 用普通字号（仅保留颜色区分）；两位数/负数才需要缩小
    if (n === 9) return ' big';
    return ' wide' + (n < 0 ? ' neg' : ' big');
  }

  function renderBoard() {
    var segCount = !!state.options.segCount;
    var segLongest = !!state.options.segLongest;
    var segBoth = segCount && segLongest;
    for (var r = 0; r < ROWS; r++) {
      for (var c = 0; c < COLS; c++) {
        var cell = grid[r][c];
        var el = els[r][c].el;
        var cls = 'ms-cell';
        var text = '';
        var badge = '';
        var segSub = '';

        if (cell.hit) {
          cls += ' mine hit';
        } else if (cell.revealed) {
          cls += ' revealed';
          if (cell.adj !== 0) {
            if (segBoth) {
              // 大数字 = 最长段长度（常规颜色），右下角紫色小字 = 段数
              cls += ' seg-both' + clueClass(cell.segLen);
              text = String(cell.segLen);
              segSub = String(cell.adj);
            } else if (segCount) {
              cls += ' seg-count';
              text = String(cell.adj);
            } else {
              cls += clueClass(cell.adj);
              text = String(cell.adj);
            }
          } else if (cell.hasAdjMine) {
            cls += ' zero';
            text = '0';
          }
        } else if (cell.flagCount > 0) {
          var wrongFlag = state.over && !state.won && (cell.mine === 0 ||
            (cell.mine > 0 && cell.flagType === 'neg') ||
            (cell.mine < 0 && cell.flagType === 'pos'));
          if (wrongFlag) cls += ' mine wrong';
          else {
            cls += ' flag';
            if (cell.flagType === 'neg') cls += ' flag-neg';
            if (cell.flagCount > 1) {
              cls += ' multi-flag';
              badge = String(cell.flagCount);
            }
          }
        } else if (state.over && cell.mine !== 0) {
          cls += ' mine';
        }

        if (el.className !== cls) el.className = cls;
        if (el.textContent !== text) el.textContent = text;
        if (badge) el.dataset.flagCount = badge;
        else if (el.hasAttribute('data-flag-count')) el.removeAttribute('data-flag-count');
        if (segSub) el.dataset.segCount = segSub;
        else if (el.hasAttribute('data-seg-count')) el.removeAttribute('data-seg-count');
      }
    }
    updateCounters();
  }

  function stopTimer() {
    if (state.timerId !== null) {
      window.clearInterval(state.timerId);
      state.timerId = null;
    }
    if (state.gibbleId !== null) {
      window.clearInterval(state.gibbleId);
      state.gibbleId = null;
    }
  }

  function startTimer() {
    if (state.timerId !== null) return;
    state.timerId = window.setInterval(function () {
      if (state.seconds < 999) state.seconds += 1;
      updateCounters();
    }, 1000);
  }

  // 未知雷数时，剩余雷数显示为乱码并每 0.25 秒刷新一次（独立于计时器）
  function startGibble() {
    if (!state.options.unknown || state.gibbleId !== null) return;
    state.gibbleId = window.setInterval(function () {
      if (state.over) return;
      mineEl.textContent = gibberish();
    }, 250);
  }

  function newGame() {
    stopTimer();
    var segMode = !!(chosenOptions.segCount || chosenOptions.segLongest);
    state.options = {
      m2: segMode ? false : chosenOptions.m2,
      m3: segMode ? false : chosenOptions.m3,
      n1: segMode ? false : chosenOptions.n1,
      n2: segMode ? false : chosenOptions.n2,
      n3: segMode ? false : chosenOptions.n3,
      unknown: chosenOptions.unknown,
      segCount: chosenOptions.segCount,
      segLongest: chosenOptions.segLongest
    };
    state.simple = isSimple(state.options);
    state.maxPosFlags = computeMaxPosFlags(state.options);
    state.maxNegFlags = computeMaxNegFlags(state.options);
    state.flagType = 'pos';
    state.totalMines = pickTotalMines(state.options);
    state.placed = false;
    state.over = false;
    state.won = false;
    state.flags = 0;
    state.revealedCount = 0;
    state.seconds = 0;
    state.hitCount = 0;
    state.mineCells = 0;

    for (var r = 0; r < ROWS; r++) {
      for (var c = 0; c < COLS; c++) {
        grid[r][c].mine = 0;
        grid[r][c].revealed = false;
        grid[r][c].flagCount = 0;
        grid[r][c].flagType = null;
        grid[r][c].hit = false;
        grid[r][c].adj = 0;
        grid[r][c].segLen = 0;
        grid[r][c].hasAdjMine = false;
      }
    }
    if (overlayEl) overlayEl.hidden = true;
    if (faceEl) faceEl.innerHTML = FACE_SMILE;
    updateFlagTypeUI();
    renderBoard();
    startGibble();
  }

  /* ---------- 布雷（首点 3×3 安全；多雷 / 负雷只改变雷格数值） ---------- */
  function placeMines(safeR, safeC) {
    var safe = {};
    for (var dr = -1; dr <= 1; dr++) {
      for (var dc = -1; dc <= 1; dc++) {
        var sr = safeR + dr;
        var sc = safeC + dc;
        if (sr >= 0 && sr < ROWS && sc >= 0 && sc < COLS) safe[sr + ',' + sc] = true;
      }
    }

    var pool = [];
    for (var r = 0; r < ROWS; r++) {
      for (var c = 0; c < COLS; c++) {
        if (!safe[r + ',' + c]) pool.push([r, c]);
      }
    }
    for (var i = pool.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = pool[i];
      pool[i] = pool[j];
      pool[j] = tmp;
    }

    var total = Math.min(state.totalMines, pool.length);
    for (var k = 0; k < total; k++) {
      grid[pool[k][0]][pool[k][1]].mine = pickMineValue(state.options);
    }
    state.mineCells = total;

    // 线索 = 周围 8 格雷值的总和（负数会扣减，多雷会叠加）
    for (var rr = 0; rr < ROWS; rr++) {
      for (var cc = 0; cc < COLS; cc++) {
        var sum = 0;
        var hasMine = false;
        for (var ar = -1; ar <= 1; ar++) {
          for (var ac = -1; ac <= 1; ac++) {
            if (ar === 0 && ac === 0) continue;
            var nr = rr + ar;
            var nc = cc + ac;
            if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) {
              var mv = grid[nr][nc].mine;
              sum += mv;
              if (mv !== 0) hasMine = true;
            }
          }
        }
        grid[rr][cc].adj = sum;
        grid[rr][cc].hasAdjMine = hasMine;
      }
    }

    // 连续模式：周围 8 格按环形顺序（上→右上→右→右下→下→左下→左→左上）数连续雷段
    if (state.options.segCount || state.options.segLongest) {
      for (var sr2 = 0; sr2 < ROWS; sr2++) {
        for (var sc2 = 0; sc2 < COLS; sc2++) {
          var runs = ringRuns(sr2, sc2);
          var cell2 = grid[sr2][sc2];
          cell2.hasAdjMine = runs.count > 0;
          cell2.segLen = runs.longest;
          cell2.adj = state.options.segCount ? runs.count : runs.longest;
        }
      }
    }
    state.placed = true;
  }

  // 环形相邻（首尾相连）的连续雷：返回 { count: 段数, longest: 最长段长度 }
  function ringRuns(r, c) {
    var dirs = [[-1, 0], [-1, 1], [0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1]];
    var bits = [];
    var i;
    for (i = 0; i < 8; i++) {
      var nr = r + dirs[i][0];
      var nc = c + dirs[i][1];
      bits.push(nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && grid[nr][nc].mine !== 0 ? 1 : 0);
    }
    var any = false;
    var all = true;
    for (i = 0; i < 8; i++) {
      if (bits[i]) any = true;
      else all = false;
    }
    if (!any) return { count: 0, longest: 0 };
    if (all) return { count: 1, longest: 8 };
    var start = bits.indexOf(0);
    var count = 0;
    var longest = 0;
    var run = 0;
    for (var k = 1; k <= 8; k++) {
      if (bits[(start + k) % 8]) {
        run += 1;
        if (run > longest) longest = run;
      } else if (run > 0) {
        count += 1;
        run = 0;
      }
    }
    if (run > 0) {
      count += 1;
      if (run > longest) longest = run;
    }
    return { count: count, longest: longest };
  }

  function floodReveal(r0, c0) {
    var stack = [[r0, c0]];
    while (stack.length) {
      var pos = stack.pop();
      var r = pos[0];
      var c = pos[1];
      var cell = grid[r][c];
      if (!cell || cell.revealed || cell.flagCount > 0 || cell.hit || cell.mine !== 0) continue;
      cell.revealed = true;
      state.revealedCount += 1;
      if (cell.adj === 0 && !cell.hasAdjMine) {
        for (var dr = -1; dr <= 1; dr++) {
          for (var dc = -1; dc <= 1; dc++) {
            if (dr === 0 && dc === 0) continue;
            var nr = r + dr;
            var nc = c + dc;
            if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) continue;
            var n = grid[nr][nc];
            if (!n.revealed && n.flagCount === 0 && !n.hit && n.mine === 0) stack.push([nr, nc]);
          }
        }
      }
    }
  }

  function hitMine(r, c) {
    if (state.over) return;
    var cell = grid[r][c];
    if (!cell || cell.hit || cell.revealed) return;
    cell.hit = true;
    state.hitCount += 1;
    renderBoard();
  }

  function revealCell(r, c) {
    if (state.over) return;
    if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return;
    var cell = grid[r][c];
    if (!cell || cell.revealed || cell.flagCount > 0 || cell.hit) return;

    if (!state.placed) {
      placeMines(r, c);
      startTimer();
    }
    if (cell.mine !== 0) {
      hitMine(r, c);
      return;
    }
    floodReveal(r, c);
    renderBoard();
    checkEnd();
  }

  function toggleFlag(r, c) {
    if (state.over) return;
    if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return;
    var cell = grid[r][c];
    if (!cell || cell.revealed || cell.hit) return;
    var active = (state.flagType === 'neg' && state.maxNegFlags > 0) ? 'neg' : 'pos';
    var max = active === 'neg' ? state.maxNegFlags : state.maxPosFlags;
    if (max < 1) max = 1;
    var wasFlagged = cell.flagCount > 0;
    if (wasFlagged && cell.flagType !== active) {
      // 切换了旗子颜色：把这一格改成当前颜色，从 1 面旗重新开始
      cell.flagType = active;
      cell.flagCount = 1;
    } else {
      var next = cell.flagCount >= max ? 0 : cell.flagCount + 1;
      cell.flagCount = next;
      cell.flagType = next > 0 ? active : null;
    }
    var isFlagged = cell.flagCount > 0;
    if (wasFlagged !== isFlagged) state.flags += isFlagged ? 1 : -1;
    renderBoard();
  }

  function chord(r, c) {
    if (state.over) return;
    if (!state.simple) return; // 多雷 / 负雷时数字不是雷格数量，禁用双击展开
    if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return;
    var cell = grid[r][c];
    if (!cell || !cell.revealed || cell.adj === 0) return;

    var flags = 0;
    var neighbors = [];
    for (var dr = -1; dr <= 1; dr++) {
      for (var dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        var nr = r + dr;
        var nc = c + dc;
        if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) continue;
        neighbors.push([nr, nc]);
        if (grid[nr][nc].flagCount > 0) flags += 1;
      }
    }
    if (flags !== cell.adj) return;
    for (var i = 0; i < neighbors.length; i++) {
      if (state.over) break;
      var nr2 = neighbors[i][0];
      var nc2 = neighbors[i][1];
      var n2 = grid[nr2][nc2];
      if (n2.flagCount === 0 && !n2.revealed && !n2.hit) revealCell(nr2, nc2);
    }
  }

  function primaryAction(r, c) {
    if (state.over) return;
    if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return;
    var cell = grid[r][c];
    if (!cell || cell.hit) return;
    if (cell.revealed) {
      chord(r, c);
      return;
    }
    if (cell.flagCount > 0) return;
    revealCell(r, c);
  }

  function totalSuffix() {
    return state.options.unknown ? '（本局雷数 ' + state.totalMines + '）' : '';
  }

  function checkEnd() {
    if (state.over) return;
    if (state.revealedCount < TOTAL_CELLS - state.mineCells) return;

    state.over = true;
    stopTimer();

    if (state.hitCount === 0) {
      state.won = true;
      // 清掉错旗，并给所有雷格按颗数插旗
      for (var r = 0; r < ROWS; r++) {
        for (var c = 0; c < COLS; c++) {
          var cell = grid[r][c];
          if (cell.mine !== 0) {
            var n = Math.abs(cell.mine);
            cell.flagCount = n;
            cell.flagType = cell.mine > 0 ? 'pos' : 'neg';
          } else if (cell.flagCount > 0) {
            cell.flagCount = 0;
            cell.flagType = null;
          }
        }
      }
      state.flags = state.mineCells;
      if (faceEl) faceEl.innerHTML = FACE_WIN;
      renderBoard();
      showResult('你赢了！用时 ' + state.seconds + ' 秒' + totalSuffix(), FACE_WIN);
    } else {
      state.won = false;
      if (faceEl) faceEl.innerHTML = FACE_LOSE;
      renderBoard();
      showResult('游戏结束：踩雷 ' + state.hitCount + ' 次，用时 ' + state.seconds + ' 秒' + totalSuffix(), FACE_LOSE);
    }
  }

  function showResult(text, faceSvg) {
    if (!overlayEl) return;
    if (resultTextEl) resultTextEl.textContent = text;
    if (resultEmojiEl) resultEmojiEl.innerHTML = faceSvg;
    overlayEl.hidden = false;
    if (againBtn) againBtn.focus();
  }

  /* ---------- 棋盘尺寸与手机端横向拖动 ---------- */
  function applyScroll() {
    if (scrollX < 0) scrollX = 0;
    if (scrollX > maxScroll) scrollX = maxScroll;
    boardEl.style.transform = scrollX > 0 ? 'translateX(' + (-scrollX) + 'px)' : '';
  }

  function layoutBoard() {
    if (!boardWrapEl) return;
    var wrapW = boardWrapEl.clientWidth;
    var boardW = boardEl.offsetWidth;
    maxScroll = Math.max(0, boardW - wrapW);
    if (scrollX > maxScroll) scrollX = maxScroll;
    // 棋盘比容器窄时居中；比容器宽时靠左，可横向拖动
    boardEl.style.marginLeft = maxScroll === 0
      ? Math.max(0, Math.round((wrapW - boardW) / 2)) + 'px'
      : '0px';
    applyScroll();
  }

  function fitBoard() {
    if (stageEl.hidden) return;
    var size;
    if (window.innerWidth <= 760) {
      // 手机竖屏：固定较大的格子，棋盘超出时可左右滑动
      size = 28;
    } else {
      // 桌面：棋盘宽度适配右侧内容区（侧边栏保留）
      size = Math.floor((stageEl.clientWidth - 30) / COLS);
      size = Math.max(12, Math.min(28, size));
    }
    var maxByHeight = Math.floor(window.innerHeight * 0.66 / ROWS);
    if (maxByHeight > 0 && maxByHeight < size) size = maxByHeight;
    size = Math.max(12, Math.min(28, size));
    boardEl.style.setProperty('--cell', size + 'px');
    layoutBoard();
  }

  function startGame() {
    readOptions();
    scrollX = 0;
    document.body.classList.add('ms-active');
    stageEl.hidden = false;
    newGame();
    fitBoard();
    window.scrollTo(0, 0);
  }

  function exitGame() {
    stopTimer();
    state.over = true;
    if (overlayEl) overlayEl.hidden = true;
    stageEl.hidden = true;
    document.body.classList.remove('ms-active');
    window.scrollTo(0, 0);
  }

  /* ---------- 事件 ---------- */
  if (startBtn) startBtn.addEventListener('click', startGame);
  if (flagToggleEl) {
    flagToggleEl.addEventListener('click', function () {
      if (!hasNegativeOptions(state.options)) return;
      state.flagType = state.flagType === 'neg' ? 'pos' : 'neg';
      updateFlagTypeUI();
    });
  }
  if (backEl) {
    backEl.addEventListener('click', function (e) {
      e.preventDefault();
      exitGame();
    });
  }
  if (quitBtn) quitBtn.addEventListener('click', exitGame);
  if (againBtn) {
    againBtn.addEventListener('click', function () {
      newGame();
      fitBoard();
    });
  }
  if (faceEl) {
    faceEl.addEventListener('click', function () {
      newGame();
      fitBoard();
    });
  }
  window.addEventListener('resize', fitBoard);

  boardEl.addEventListener('contextmenu', function (e) {
    e.preventDefault();
  });

  function cellFromEvent(e) {
    var t = e.target;
    if (!t || !t.closest) return null;
    var el = t.closest('.ms-cell');
    if (!el || !boardEl.contains(el)) return null;
    return { r: parseInt(el.dataset.r, 10), c: parseInt(el.dataset.c, 10) };
  }

  boardEl.addEventListener('pointerdown', function (e) {
    if (state.over) return;
    var pos = cellFromEvent(e);
    if (!pos || !isFinite(pos.r) || !isFinite(pos.c)) return;

    if (e.pointerType === 'touch' || e.pointerType === 'pen') {
      window.clearTimeout(longPressTimer);
      longPressFired = false;
      touchState = {
        id: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        startScroll: scrollX,
        dragging: false,
        r: pos.r,
        c: pos.c
      };
      try {
        boardEl.setPointerCapture(e.pointerId);
      } catch (err) { /* 忽略 */ }
      longPressTimer = window.setTimeout(function () {
        if (!touchState || touchState.dragging) return;
        longPressFired = true;
        toggleFlag(pos.r, pos.c);
      }, 420);
      return;
    }

    if (e.button === 0) {
      e.preventDefault();
      primaryAction(pos.r, pos.c);
    } else if (e.button === 1) {
      e.preventDefault();
      chord(pos.r, pos.c);
    } else if (e.button === 2) {
      e.preventDefault();
      toggleFlag(pos.r, pos.c);
    }
  });

  boardEl.addEventListener('pointermove', function (e) {
    if (!touchState || e.pointerId !== touchState.id) return;
    if (e.pointerType !== 'touch' && e.pointerType !== 'pen') return;
    var dx = e.clientX - touchState.startX;
    var dy = e.clientY - touchState.startY;
    if (!touchState.dragging) {
      if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
        touchState.dragging = true;
        window.clearTimeout(longPressTimer);
        longPressFired = false;
      } else if (Math.abs(dy) > 10) {
        // 竖向滑动交给页面滚动
        window.clearTimeout(longPressTimer);
        return;
      }
    }
    if (touchState.dragging) {
      if (e.cancelable) e.preventDefault();
      scrollX = Math.max(0, Math.min(maxScroll, touchState.startScroll - dx));
      applyScroll();
    }
  });

  boardEl.addEventListener('pointerup', function (e) {
    if (e.pointerType !== 'touch' && e.pointerType !== 'pen') return;
    window.clearTimeout(longPressTimer);
    if (!touchState || e.pointerId !== touchState.id) return;
    var pos = { r: touchState.r, c: touchState.c };
    var dragging = touchState.dragging;
    touchState = null;
    if (longPressFired) {
      longPressFired = false;
      return;
    }
    if (dragging || state.over) return;
    if (grid[pos.r][pos.c].revealed) chord(pos.r, pos.c);
    else if (grid[pos.r][pos.c].flagCount === 0) revealCell(pos.r, pos.c);
  });

  boardEl.addEventListener('pointercancel', function () {
    window.clearTimeout(longPressTimer);
    longPressFired = false;
    touchState = null;
  });

  buildBoard();
  newGame();
})();
