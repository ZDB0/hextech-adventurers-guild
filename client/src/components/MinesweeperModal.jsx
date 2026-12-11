import React, { useEffect, useState } from 'react';
import { getChampionSquareUrl } from '../utils/ddragon';
import {
  countFlags,
  createEmptyGrid,
  populateMinesNoGuess,
  revealCell,
  toggleFlagCell
} from '../utils/minesweeperLogic';
import { soundEngine } from '../utils/soundEngine';



const NUMBER_COLORS = {
  1: '#38bdf8',
  2: '#34d399',
  3: '#fb7185',
  4: '#c084fc',
  5: '#fbbf24',
  6: '#2dd4bf',
  7: '#f472b6',
  8: '#e2e8f0'
};

export default function MinesweeperModal({
  challenge,
  ddragonVersion,
  onWin,
  onLose,
  onClose
}) {
  const isQuest = challenge?.type === 'quest';
  const rows = isQuest ? 8 : 10;
  const cols = isQuest ? 8 : 10;
  const totalMines = isQuest ? 10 : 16;
  const rewardCoins = isQuest ? 2 : 4;

  const [grid, setGrid] = useState(() => createEmptyGrid(rows, cols));
  const [isFirstClick, setIsFirstClick] = useState(true);
  const [status, setStatus] = useState('playing'); // 'playing' | 'won' | 'lost'
  const [seconds, setSeconds] = useState(0);

  // Таймер гри Сапер
  useEffect(() => {
    if (status !== 'playing') return;
    const interval = setInterval(() => {
      setSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [status]);

  // Лівий клік (ЛКМ) — відкрити клітинку
  const handleCellClick = (r, c) => {
    if (status !== 'playing') return;

    let workingGrid = grid;
    if (isFirstClick) {
      workingGrid = populateMinesNoGuess(rows, cols, totalMines, r, c);
      setIsFirstClick(false);
    }

    const target = workingGrid[r][c];
    if (target.isRevealed || target.isFlagged) return;

    const result = revealCell(workingGrid, r, c);
    setGrid(result.grid);

    if (result.hitMine) {
      soundEngine.playMineExplosion();
      setStatus('lost');
    } else if (result.won) {
      soundEngine.playChallengeWin();
      setStatus('won');
    } else {
      soundEngine.playDialogClick();
    }
  };

  // Правий клік (ПКМ) — встановити або зняти прапорець
  const handleCellContextMenu = (e, r, c) => {
    e.preventDefault();
    if (status !== 'playing' || isFirstClick) return;
    if (grid[r][c].isRevealed) return;

    soundEngine.playDialogClick();
    setGrid((prev) => toggleFlagCell(prev, r, c));
  };

  const flagsPlaced = countFlags(grid);
  const remainingMines = totalMines - flagsPlaced;
  const cellSize = isQuest ? 40 : 34;

  return (
    <div className="modal-backdrop">
      <div
        className="hex-panel"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: isQuest ? '470px' : '500px',
          padding: '22px 24px',
          borderColor: isQuest ? 'var(--hextech-cyan)' : 'var(--crimson-accent)',
          boxShadow: isQuest
            ? '0 0 42px rgba(10, 200, 185, 0.35)'
            : '0 0 42px rgba(232, 64, 87, 0.35)'
        }}
      >
        {/* Заголовок випробування (Синій квест або Бій проти чемпіона) */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            marginBottom: '14px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {!isQuest && challenge?.championId && (
              <img
                src={getChampionSquareUrl(challenge.championId, ddragonVersion)}
                alt={challenge.championName}
                style={{
                  width: '46px',
                  height: '46px',
                  borderRadius: '50%',
                  border: '2px solid var(--crimson-accent)'
                }}
              />
            )}
            <div>
              <div
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.14em',
                  color: isQuest ? 'var(--hextech-cyan)' : 'var(--crimson-accent)'
                }}
              >
                {isQuest
                  ? `Синій квест • Поле ${rows}×${cols} (${totalMines} мін)`
                  : `Ворожий чемпіон • Поле ${rows}×${cols} (${totalMines} мін)`}
              </div>
              <h2 className="hex-title" style={{ fontSize: '1.15rem', marginTop: '2px' }}>
                {isQuest ? challenge?.title : challenge?.championName}
              </h2>
            </div>
          </div>

          {status === 'playing' && (
            <button
              type="button"
              className="hex-btn"
              onClick={() => {
                soundEngine.playDialogClick();
                onClose();
              }}
              style={{ padding: '6px 12px', fontSize: '0.76rem' }}
            >
              Відступити
            </button>
          )}
        </div>

        {/* Верхня панель Сапера: Лічильник мін та Таймер */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '9px 14px',
            marginBottom: '14px',
            background: 'rgba(1, 10, 19, 0.9)',
            border: '1px solid rgba(200, 170, 110, 0.35)',
            fontFamily: 'var(--font-display)',
            fontWeight: 700,
            fontSize: '0.95rem'
          }}
        >
          <div style={{ color: '#ff7a8c' }}>
            💣 Міни: <span>{remainingMines}</span>
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--gold-muted)', fontFamily: 'var(--font-body)' }}>
            ЛКМ — відкрити • ПКМ — прапорець
          </div>
          <div style={{ color: 'var(--hextech-cyan)' }}>
            ⏱ <span>{seconds}с</span>
          </div>
        </div>

        {/* Ігрове поле Сапера */}
        <div
          onContextMenu={(e) => e.preventDefault()}
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${cols}, ${cellSize}px)`,
            gap: '3px',
            justifyContent: 'center',
            padding: '10px',
            background: '#02070e',
            border: '1px solid var(--gold-dark)'
          }}
        >
          {grid.map((row, rIdx) =>
            row.map((cell, cIdx) => {
              const isMineRevealed = cell.isRevealed && cell.isMine;
              const isSafeRevealed = cell.isRevealed && !cell.isMine;

              return (
                <button
                  key={`${rIdx}-${cIdx}`}
                  type="button"
                  onClick={() => handleCellClick(rIdx, cIdx)}
                  onContextMenu={(e) => handleCellContextMenu(e, rIdx, cIdx)}
                  style={{
                    width: `${cellSize}px`,
                    height: `${cellSize}px`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 800,
                    fontSize: isQuest ? '1rem' : '0.9rem',
                    cursor: cell.isRevealed || status !== 'playing' ? 'default' : 'pointer',
                    border: isMineRevealed
                      ? '1px solid #ff4d67'
                      : isSafeRevealed
                      ? '1px solid rgba(120, 90, 40, 0.25)'
                      : '1px solid rgba(200, 170, 110, 0.5)',
                    background: isMineRevealed
                      ? 'radial-gradient(circle, #9e1b30, #420913)'
                      : isSafeRevealed
                      ? 'rgba(7, 18, 34, 0.95)'
                      : 'linear-gradient(180deg, #1b2f4a 0%, #0d1c33 100%)',
                    boxShadow:
                      !cell.isRevealed && status === 'playing'
                        ? 'inset 0 1px 0 rgba(240, 230, 210, 0.2)'
                        : 'none',
                    color: cell.adjacentMines ? NUMBER_COLORS[cell.adjacentMines] : '#f0e6d2',
                    transition: 'background 0.1s ease'
                  }}
                >
                  {isMineRevealed
                    ? '💥'
                    : cell.isFlagged && !cell.isRevealed
                    ? '🚩'
                    : isSafeRevealed && cell.adjacentMines > 0
                    ? cell.adjacentMines
                    : ''}
                </button>
              );
            })
          )}
        </div>

        {/* Підсумок раунду Сапера */}
        {status === 'won' && (
          <div
            className="animate-banner-slam"
            style={{
              marginTop: '16px',
              padding: '14px 16px',
              background: 'rgba(10, 50, 77, 0.9)',
              border: '1px solid var(--hextech-cyan)',
              textAlign: 'center'
            }}
          >
            <div
              className="hex-title"
              style={{ fontSize: '1.1rem', color: '#7ef9f0', marginBottom: '4px' }}
            >
              {isQuest ? 'Аномалію знешкоджено!' : `${challenge?.championName} переможений!`}
            </div>
            <p style={{ fontSize: '0.85rem', color: 'var(--gold-bright)', marginBottom: '12px' }}>
              Ваша нагорода: <strong>+{rewardCoins} золотих монет</strong>
            </p>
            <button
              type="button"
              className="hex-btn hex-btn-cyan"
              onClick={onWin}
              style={{ width: '100%' }}
            >
              Забрати +{rewardCoins} монет і продовжити
            </button>
          </div>
        )}

        {status === 'lost' && (
          <div
            className="animate-banner-slam"
            style={{
              marginTop: '16px',
              padding: '14px 16px',
              background: 'rgba(61, 18, 25, 0.92)',
              border: '1px solid var(--crimson-accent)',
              textAlign: 'center'
            }}
          >
            <div
              className="hex-title"
              style={{ fontSize: '1.1rem', color: '#ff7a8c', marginBottom: '4px' }}
            >
              Ви підірвалися на хекстек-міні!
            </div>
            <p style={{ fontSize: '0.85rem', color: '#ffd6dc', marginBottom: '12px' }}>
              Ви втрачаєте <strong>1 життя</strong> у поточному рейді.
            </p>
            <button
              type="button"
              className="hex-btn hex-btn-crimson"
              onClick={onLose}
              style={{ width: '100%' }}
            >
              Повернутися на мапу (-1 життя)
            </button>
          </div>
        )}
      </div>
    </div>
  );
}