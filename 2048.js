/* WorkEnder · agwolf.top — 网页 2048（纯 JavaScript，无依赖） */
(function () {
  'use strict';

  var SIZE = 4;
  var BEST_KEY = 'workender-2048-best';

  var tilesEl = document.getElementById('tiles');
  var boardEl = document.getElementById('board');
  var scoreEl = document.getElementById('score');
  var bestEl = document.getElementById('best');
  var overlayEl = document.getElementById('overlay');
  var overlayTextEl = document.getElementById('overlayText');
  var continueBtn = document.getElementById('continueBtn');
  var retryBtn = document.getElementById('retryBtn');
  var newGameBtn = document.getElementById('newGameBtn');

  if (!tilesEl || !boardEl || !scoreEl || !bestEl) return;

  var cells = [];
  var score = 0;
  var best = 0;
  var state = { won: false, keepPlaying: false, over: false };

  try {
    best = parseInt(window.localStorage.getItem(BEST_KEY) || '0', 10) || 0;
  } catch (e) {
    best = 0;
  }

  var keyMap = {
    ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
    KeyW: 'up', KeyA: 'left', KeyS: 'down', KeyD: 'right',
    w: 'up', a: 'left', s: 'down', d: 'right',
    W: 'up', A: 'left', S: 'down', D: 'right'
  };

  var dirs = {
    up:    { dr: -1, dc: 0, rows: [0, 1, 2, 3], cols: [0, 1, 2, 3] },
    right: { dr: 0, dc: 1, rows: [0, 1, 2, 3], cols: [3, 2, 1, 0] },
    down:  { dr: 1, dc: 0, rows: [3, 2, 1, 0], cols: [0, 1, 2, 3] },
    left:  { dr: 0, dc: -1, rows: [0, 1, 2, 3], cols: [0, 1, 2, 3] }
  };

  function Tile(row, col, value) {
    this.row = row;
    this.col = col;
    this.value = value;
    this.prevRow = null;
    this.prevCol = null;
    this.mergedFrom = null;
  }

  function savePos(tile) {
    tile.prevRow = tile.row;
    tile.prevCol = tile.col;
  }

  function randomInt(n) {
    return Math.floor(Math.random() * n);
  }

  function emptyCells() {
    var list = [];
    for (var r = 0; r < SIZE; r++) {
      for (var c = 0; c < SIZE; c++) {
        if (!cells[r][c]) list.push({ r: r, c: c });
      }
    }
    return list;
  }

  function addRandomTile() {
    var empty = emptyCells();
    if (!empty.length) return null;
    var p = empty[randomInt(empty.length)];
    var tile = new Tile(p.r, p.c, Math.random() < 0.9 ? 2 : 4);
    cells[p.r][p.c] = tile;
    return tile;
  }

  function tileClass(value) {
    if (value <= 8192) return 'tile tile-' + value;
    return 'tile tile-super';
  }

  function createTileEl(tile) {
    var el = document.createElement('div');
    el.className = tileClass(tile.value);
    var inner = document.createElement('div');
    inner.className = 'tile-inner';
    inner.textContent = String(tile.value);
    el.appendChild(inner);
    return el;
  }

  function setPos(el, row, col) {
    el.style.left = (col * 25) + '%';
    el.style.top = (row * 25) + '%';
  }

  function render() {
    var frag = document.createDocumentFragment();
    var movers = [];
    var r, c, i, tile, el, src;

    function addTile(t) {
      if (t.mergedFrom) {
        // 参与合并的两个方块先滑到目标格，再显示合并后的新方块
        for (i = 0; i < t.mergedFrom.length; i++) {
          src = t.mergedFrom[i];
          el = createTileEl(src);
          setPos(el, src.prevRow, src.prevCol);
          frag.appendChild(el);
          if (src.prevRow !== t.row || src.prevCol !== t.col) {
            movers.push({ el: el, row: t.row, col: t.col });
          }
        }
        el = createTileEl(t);
        el.classList.add('tile-merged');
        setPos(el, t.row, t.col);
        frag.appendChild(el);
      } else if (t.prevRow === null) {
        el = createTileEl(t);
        el.classList.add('tile-new');
        setPos(el, t.row, t.col);
        frag.appendChild(el);
      } else {
        el = createTileEl(t);
        setPos(el, t.prevRow, t.prevCol);
        frag.appendChild(el);
        if (t.prevRow !== t.row || t.prevCol !== t.col) {
          movers.push({ el: el, row: t.row, col: t.col });
        }
      }
    }

    for (r = 0; r < SIZE; r++) {
      for (c = 0; c < SIZE; c++) {
        if (cells[r][c]) addTile(cells[r][c]);
      }
    }

    tilesEl.innerHTML = '';
    tilesEl.appendChild(frag);

    if (movers.length) {
      window.requestAnimationFrame(function () {
        window.requestAnimationFrame(function () {
          for (var k = 0; k < movers.length; k++) {
            setPos(movers[k].el, movers[k].row, movers[k].col);
          }
        });
      });
    }

    // 记录这一回合的位置，供下一回合计算滑动动画
    for (r = 0; r < SIZE; r++) {
      for (c = 0; c < SIZE; c++) {
        if (cells[r][c]) savePos(cells[r][c]);
      }
    }

    scoreEl.textContent = String(score);
    bestEl.textContent = String(best);
  }

  function hasMoves() {
    if (emptyCells().length) return true;
    for (var r = 0; r < SIZE; r++) {
      for (var c = 0; c < SIZE; c++) {
        var v = cells[r][c] ? cells[r][c].value : 0;
        if (c + 1 < SIZE && cells[r][c + 1] && cells[r][c + 1].value === v) return true;
        if (r + 1 < SIZE && cells[r + 1][c] && cells[r + 1][c].value === v) return true;
      }
    }
    return false;
  }

  function showOverlay(text, canContinue) {
    if (!overlayEl) return;
    overlayTextEl.textContent = text;
    continueBtn.hidden = !canContinue;
    overlayEl.classList.add('show');
  }

  function hideOverlay() {
    if (!overlayEl) return;
    overlayEl.classList.remove('show');
  }

  function move(dirName) {
    if (!dirs.hasOwnProperty(dirName)) return;
    if (state.over) return;
    if (state.won && !state.keepPlaying) return;

    var d = dirs[dirName];
    var moved = false;
    var r, c, tile, nr, nc, far, nextCell, merged;

    for (r = 0; r < SIZE; r++) {
      for (c = 0; c < SIZE; c++) {
        if (cells[r][c]) {
          cells[r][c].mergedFrom = null;
          savePos(cells[r][c]);
        }
      }
    }

    for (var ri = 0; ri < d.rows.length; ri++) {
      r = d.rows[ri];
      for (var ci = 0; ci < d.cols.length; ci++) {
        c = d.cols[ci];
        tile = cells[r][c];
        if (!tile) continue;

        nr = r + d.dr;
        nc = c + d.dc;
        while (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE && !cells[nr][nc]) {
          nr += d.dr;
          nc += d.dc;
        }
        far = { r: nr - d.dr, c: nc - d.dc };
        nextCell = (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE) ? cells[nr][nc] : null;

        if (nextCell && nextCell.value === tile.value && !nextCell.mergedFrom) {
          merged = new Tile(nextCell.row, nextCell.col, tile.value * 2);
          merged.mergedFrom = [tile, nextCell];
          cells[nextCell.row][nextCell.col] = merged;
          cells[r][c] = null;
          tile.row = nextCell.row;
          tile.col = nextCell.col;
          score += merged.value;
          moved = true;
          if (merged.value === 2048 && !state.won) state.won = true;
        } else if (far.r !== r || far.c !== c) {
          cells[r][c] = null;
          cells[far.r][far.c] = tile;
          tile.row = far.r;
          tile.col = far.c;
          moved = true;
        }
      }
    }

    if (!moved) return;

    if (score > best) {
      best = score;
      try {
        window.localStorage.setItem(BEST_KEY, String(best));
      } catch (e) { /* 忽略 */ }
    }

    addRandomTile();
    render();

    if (state.won && !state.keepPlaying) {
      showOverlay('达到 2048 了！', true);
    } else if (!hasMoves()) {
      state.over = true;
      showOverlay('没有可以移动的方块了，游戏结束。', false);
    } else if (overlayEl && overlayEl.classList.contains('show')) {
      hideOverlay();
    }
  }

  function newGame() {
    cells = [];
    for (var r = 0; r < SIZE; r++) {
      cells.push([null, null, null, null]);
    }
    score = 0;
    state = { won: false, keepPlaying: false, over: false };
    addRandomTile();
    addRandomTile();
    hideOverlay();
    render();
  }

  if (newGameBtn) newGameBtn.addEventListener('click', newGame);
  if (retryBtn) retryBtn.addEventListener('click', newGame);
  if (continueBtn) {
    continueBtn.addEventListener('click', function () {
      state.keepPlaying = true;
      hideOverlay();
    });
  }

  /* 键盘：方向键 / WASD */
  document.addEventListener('keydown', function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    var target = e.target;
    if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
    var dir = keyMap[e.code] || keyMap[e.key];
    if (!dir) return;
    e.preventDefault();
    move(dir);
  });

  /* 触屏滑动 */
  var touchX = 0;
  var touchY = 0;
  var tracking = false;

  boardEl.addEventListener('touchstart', function (e) {
    if (e.touches.length !== 1) {
      tracking = false;
      return;
    }
    tracking = true;
    touchX = e.touches[0].clientX;
    touchY = e.touches[0].clientY;
  }, { passive: true });

  boardEl.addEventListener('touchmove', function (e) {
    if (tracking) e.preventDefault();
  }, { passive: false });

  boardEl.addEventListener('touchend', function (e) {
    if (!tracking) return;
    tracking = false;
    var t = e.changedTouches[0];
    var dx = t.clientX - touchX;
    var dy = t.clientY - touchY;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    if (Math.abs(dx) > Math.abs(dy)) {
      move(dx > 0 ? 'right' : 'left');
    } else {
      move(dy > 0 ? 'down' : 'up');
    }
  }, { passive: true });

  newGame();
})();
