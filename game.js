const SIZE = 4;
let grid, score, best = +(localStorage.getItem('best2048') || 0);
let startX = 0, startY = 0;

const boardEl = document.getElementById('board');
const scoreEl = document.getElementById('score');
const bestEl = document.getElementById('best');
const overlay = document.getElementById('overlay');
const overlayMsg = document.getElementById('overlay-msg');

function init() {
  grid = Array.from({length: SIZE}, () => Array(SIZE).fill(0));
  score = 0;
  overlay.classList.add('hidden');
  addTile(); addTile(); render();
}

function addTile() {
  const empty = [];
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++)
    if (!grid[r][c]) empty.push([r, c]);
  if (!empty.length) return;
  const [r, c] = empty[Math.floor(Math.random() * empty.length)];
  grid[r][c] = Math.random() < 0.9 ? 2 : 4;
}

const colors = {2:'#eee4da',4:'#ede0c8',8:'#f2b179',16:'#f59563',32:'#f67c5f',64:'#f65e3b',
  128:'#edcf72',256:'#edcc61',512:'#edc850',1024:'#edc53f',2048:'#edc22e'};

function tileColor(v) { return colors[v] || '#3c3a32'; }
function tileFg(v) { return v <= 4 ? '#776e65' : '#f9f6f2'; }

function render() {
  boardEl.querySelectorAll('.tile').forEach(t => t.remove());
  if (!boardEl.querySelector('.cell')) {
    for (let i = 0; i < SIZE * SIZE; i++) {
      const c = document.createElement('div'); c.className = 'cell'; boardEl.appendChild(c);
    }
  }
  const cellSize = (boardEl.clientWidth - 16 - 3 * 8) / SIZE;
  const gap = 8, pad = 8;
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) {
    const v = grid[r][c];
    if (!v) continue;
    const t = document.createElement('div');
    t.className = 'tile new';
    t.textContent = v;
    const fs = v >= 1024 ? 1.4 : v >= 128 ? 1.7 : v >= 16 ? 2 : 2.4;
    t.style.cssText = 'width:' + cellSize + 'px;height:' + cellSize + 'px;left:' + (pad + c * (cellSize + gap)) + 'px;top:' + (pad + r * (cellSize + gap)) + 'px;background:' + tileColor(v) + ';color:' + tileFg(v) + ';font-size:' + fs + 'rem';
    boardEl.appendChild(t);
  }
  scoreEl.textContent = score;
  bestEl.textContent = best;
}

function slide(row) {
  let arr = row.filter(v => v);
  let gained = 0;
  for (let i = 0; i < arr.length - 1; i++) {
    if (arr[i] === arr[i + 1]) { arr[i] *= 2; gained += arr[i]; arr.splice(i + 1, 1); }
  }
  while (arr.length < SIZE) arr.push(0);
  return [arr, gained];
}

function transpose(g) { return g[0].map((_, c) => g.map(r => r[c])); }

function move(dir) {
  let g = grid.map(r => r.slice());
  let gained = 0;
  if (dir === 'left') g = g.map(r => { const a = slide(r); gained += a[1]; return a[0]; });
  if (dir === 'right') g = g.map(r => { const a = slide(r.slice().reverse()); gained += a[1]; return a[0].reverse(); });
  if (dir === 'up') { let t = transpose(g); t = t.map(r => { const a = slide(r); gained += a[1]; return a[0]; }); g = transpose(t); }
  if (dir === 'down') { let t = transpose(g); t = t.map(r => { const a = slide(r.slice().reverse()); gained += a[1]; return a[0].reverse(); }); g = transpose(t); }
  if (JSON.stringify(g) === JSON.stringify(grid)) return;
  grid = g; score += gained;
  if (score > best) { best = score; localStorage.setItem('best2048', best); }
  addTile(); render();
  if (hasWon() && !localStorage.getItem('won2048')) {
    localStorage.setItem('won2048', '1');
    show('Bravo, 2048 atteint !');
  } else if (isGameOver()) {
    localStorage.removeItem('won2048');
    show('Perdu ! Score : ' + score);
  }
}

function hasWon() { return grid.some(r => r.some(v => v >= 2048)); }

function isGameOver() {
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) {
    if (!grid[r][c]) return false;
    if (c < SIZE - 1 && grid[r][c] === grid[r][c + 1]) return false;
    if (r < SIZE - 1 && grid[r][c] === grid[r + 1][c]) return false;
  }
  return true;
}

function show(msg) {
  overlayMsg.textContent = msg;
  overlay.classList.remove('hidden');
}

document.addEventListener('keydown', e => {
  const map = {ArrowLeft:'left', ArrowRight:'right', ArrowUp:'up', ArrowDown:'down'};
  if (map[e.key]) { e.preventDefault(); move(map[e.key]); }
});

boardEl.addEventListener('touchstart', e => { startX = e.touches[0].clientX; startY = e.touches[0].clientY; }, {passive:true});
boardEl.addEventListener('touchend', e => {
  const dx = e.changedTouches[0].clientX - startX;
  const dy = e.changedTouches[0].clientY - startY;
  if (Math.abs(dx) < 20 && Math.abs(dy) < 20) return;
  move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
}, {passive:true});

boardEl.addEventListener('mousedown', e => { startX = e.clientX; startY = e.clientY; });
boardEl.addEventListener('mouseup', e => {
  const dx = e.clientX - startX, dy = e.clientY - startY;
  if (Math.abs(dx) < 20 && Math.abs(dy) < 20) return;
  move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
});

document.getElementById('new-game').onclick = init;
document.getElementById('retry').onclick = init;
window.addEventListener('resize', render);
init();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js');
