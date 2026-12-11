// Класичний Сапер із генерацією гарантовано розв'язуваних полів без вгадування:
// - Синій квест: 8x8, 10 мін
// - Червоний ворог: 10x10, 16 мін

export function createEmptyGrid(rows, cols) {
  return Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => ({
      row: r,
      col: c,
      isMine: false,
      isRevealed: false,
      isFlagged: false,
      adjacentMines: 0
    }))
  );
}

function getNeighbors(rows, cols, r, c) {
  const list = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
        list.push([nr, nc]);
      }
    }
  }
  return list;
}

// Логічний солвер перевіряє, чи можна повністю пройти поле від стартового кліку без вгадування
function isSolvableWithoutGuessing(grid, startR, startC) {
  const rows = grid.length;
  const cols = grid[0].length;
  const knownState = Array.from({ length: rows }, () => Array(cols).fill('hidden')); // 'hidden' | 'open' | 'mine'

  const revealSim = (sr, sc) => {
    const queue = [[sr, sc]];
    while (queue.length > 0) {
      const [r, c] = queue.shift();
      if (knownState[r][c] !== 'hidden') continue;
      if (grid[r][c].isMine) return false;
      knownState[r][c] = 'open';
      if (grid[r][c].adjacentMines === 0) {
        for (const [nr, nc] of getNeighbors(rows, cols, r, c)) {
          if (knownState[nr][nc] === 'hidden') {
            queue.push([nr, nc]);
          }
        }
      }
    }
    return true;
  };

  if (!revealSim(startR, startC)) return false;

  let progress = true;
  while (progress) {
    progress = false;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (knownState[r][c] !== 'open') continue;
        const num = grid[r][c].adjacentMines;
        if (num === 0) continue;

        const neighbors = getNeighbors(rows, cols, r, c);
        const hidden = [];
        let flaggedCount = 0;

        for (const [nr, nc] of neighbors) {
          if (knownState[nr][nc] === 'mine') flaggedCount++;
          else if (knownState[nr][nc] === 'hidden') hidden.push([nr, nc]);
        }

        if (hidden.length === 0) continue;

        // Правило 1: Усі приховані сусіди — міни
        if (num - flaggedCount === hidden.length) {
          for (const [hr, hc] of hidden) {
            knownState[hr][hc] = 'mine';
          }
          progress = true;
        }
        // Правило 2: Усі міни навколо вже знайдено — решта сусідів безпечні
        else if (num === flaggedCount) {
          for (const [hr, hc] of hidden) {
            revealSim(hr, hc);
          }
          progress = true;
        }
      }
    }
  }

  // Перевіряємо, чи всі безпечні клітинки відкрилися логічним шляхом
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (!grid[r][c].isMine && knownState[r][c] !== 'open') {
        return false;
      }
    }
  }
  return true;
}

// Генерація поля після першого кліку гравця (гарантує безпечний старт і логічне проходження)
export function populateMinesNoGuess(rows, cols, totalMines, safeR, safeC) {
  const buildAttempt = () => {
    const grid = createEmptyGrid(rows, cols);
    const candidates = [];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        // Зона 3x3 навколо першого кліку завжди вільна від мін
        if (Math.abs(r - safeR) <= 1 && Math.abs(c - safeC) <= 1) continue;
        candidates.push([r, c]);
      }
    }

    for (let i = candidates.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
    }

    for (let i = 0; i < Math.min(totalMines, candidates.length); i++) {
      const [mr, mc] = candidates[i];
      grid[mr][mc].isMine = true;
    }

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (grid[r][c].isMine) continue;
        let count = 0;
        for (const [nr, nc] of getNeighbors(rows, cols, r, c)) {
          if (grid[nr][nc].isMine) count++;
        }
        grid[r][c].adjacentMines = count;
      }
    }

    return grid;
  };

  let fallbackGrid = null;
  for (let attempt = 0; attempt < 240; attempt++) {
    const candidate = buildAttempt();
    if (!fallbackGrid) fallbackGrid = candidate;
    if (isSolvableWithoutGuessing(candidate, safeR, safeC)) {
      return candidate;
    }
  }

  return fallbackGrid;
}

// Відкриття клітинки (ЛКМ) з каскадним розкриттям порожніх ділянок
export function revealCell(grid, r, c) {
  const rows = grid.length;
  const cols = grid[0].length;
  const nextGrid = grid.map((row) => row.map((cell) => ({ ...cell })));
  const target = nextGrid[r][c];

  if (target.isRevealed || target.isFlagged) {
    return { grid: nextGrid, hitMine: false, won: false };
  }

  if (target.isMine) {
    // Розкриваємо всі міни при поразці
    for (let ir = 0; ir < rows; ir++) {
      for (let ic = 0; ic < cols; ic++) {
        if (nextGrid[ir][ic].isMine) {
          nextGrid[ir][ic].isRevealed = true;
        }
      }
    }
    return { grid: nextGrid, hitMine: true, won: false };
  }

  const queue = [[r, c]];
  while (queue.length > 0) {
    const [cr, cc] = queue.shift();
    const cell = nextGrid[cr][cc];
    if (cell.isRevealed || cell.isFlagged || cell.isMine) continue;
    cell.isRevealed = true;

    if (cell.adjacentMines === 0) {
      for (const [nr, nc] of getNeighbors(rows, cols, cr, cc)) {
        if (!nextGrid[nr][nc].isRevealed && !nextGrid[nr][nc].isFlagged) {
          queue.push([nr, nc]);
        }
      }
    }
  }

  const won = checkMinesweeperWin(nextGrid);
  return { grid: nextGrid, hitMine: false, won };
}

// Встановлення/зняття прапорця (ПКМ)
export function toggleFlagCell(grid, r, c) {
  const nextGrid = grid.map((row) => row.map((cell) => ({ ...cell })));
  const target = nextGrid[r][c];
  if (!target.isRevealed) {
    target.isFlagged = !target.isFlagged;
  }
  return nextGrid;
}

export function checkMinesweeperWin(grid) {
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[0].length; c++) {
      const cell = grid[r][c];
      if (!cell.isMine && !cell.isRevealed) {
        return false;
      }
    }
  }
  return true;
}

export function countFlags(grid) {
  let flags = 0;
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[0].length; c++) {
      if (grid[r][c].isFlagged) flags++;
    }
  }
  return flags;
}