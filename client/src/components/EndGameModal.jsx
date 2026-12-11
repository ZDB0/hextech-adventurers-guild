import React, { useEffect } from 'react';
import { soundEngine } from '../utils/soundEngine';



export default function EndGameModal({ result, totalCoins = 0, onPlayAgain, onReturnHome }) {
  const isVictory = Boolean(result?.isVictory);

  useEffect(() => {
    soundEngine.playEndBanner(isVictory);
  }, [isVictory]);

  const formatDuration = (sec = 0) => {
    const mins = Math.floor(sec / 60);
    const secs = sec % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  return (
    <div className="modal-backdrop" style={{ zIndex: 1200 }}>
      <div
        className={`animate-banner-slam ${isVictory ? 'banner-victory' : 'banner-defeat'}`}
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '540px',
          padding: '34px 32px',
          textAlign: 'center',
          position: 'relative',
          overflow: 'hidden'
        }}
      >
        {/* Декоративне радіальне сяйво позаду емблеми */}
        <div
          style={{
            position: 'absolute',
            top: '-40px',
            left: '50%',
            transform: 'translateX(-50%)',
            width: '340px',
            height: '200px',
            background: isVictory
              ? 'radial-gradient(circle, rgba(10, 200, 185, 0.35) 0%, transparent 70%)'
              : 'radial-gradient(circle, rgba(232, 64, 87, 0.35) 0%, transparent 70%)',
            pointerEvents: 'none'
          }}
        />

        {/* Геральдична емблема League of Legends (Hextech / Crimson Crest) */}
        <div style={{ position: 'relative', marginBottom: '12px' }}>
          <svg width="120" height="84" viewBox="0 0 120 84" style={{ margin: '0 auto' }}>
            <defs>
              <linearGradient id="crestGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor={isVictory ? '#a6fff8' : '#ff8fa0'} />
                <stop offset="50%" stopColor={isVictory ? '#0ac8b9' : '#e84057'} />
                <stop offset="100%" stopColor={isVictory ? '#044b66' : '#5c1622'} />
              </linearGradient>
              <linearGradient id="wingGold" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#f0e6d2" />
                <stop offset="50%" stopColor="#c8aa6e" />
                <stop offset="100%" stopColor="#785a28" />
              </linearGradient>
            </defs>

            {/* Крила рамки */}
            <polygon
              points="10,22 44,32 38,52 16,44"
              fill="url(#wingGold)"
              opacity="0.9"
            />
            <polygon
              points="110,22 76,32 82,52 104,44"
              fill="url(#wingGold)"
              opacity="0.9"
            />

            {/* Центральний щит */}
            <polygon
              points="60,6 84,24 78,62 60,78 42,62 36,24"
              fill="url(#crestGrad)"
              stroke="url(#wingGold)"
              strokeWidth="2.5"
            />

            {/* Внутрішній кристал */}
            <polygon
              points="60,18 70,40 60,64 50,40"
              fill="rgba(255, 255, 255, 0.45)"
            />
          </svg>
        </div>

        {/* Головний заголовок VICTORY / DEFEAT */}
        <h1
          className="hex-title"
          style={{
            fontSize: 'clamp(2.3rem, 5vw, 3.2rem)',
            fontWeight: 900,
            letterSpacing: '0.14em',
            color: isVictory ? '#7ef9f0' : '#ff6b80',
            textShadow: isVictory
              ? '0 0 26px rgba(10, 200, 185, 0.85), 0 4px 12px rgba(0, 0, 0, 0.9)'
              : '0 0 26px rgba(232, 64, 87, 0.85), 0 4px 12px rgba(0, 0, 0, 0.9)',
            marginBottom: '4px'
          }}
        >
          {isVictory ? 'VICTORY' : 'DEFEAT'}
        </h1>

        <p
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: '0.95rem',
            letterSpacing: '0.14em',
            textTransform: 'uppercase',
            color: isVictory ? 'var(--gold-bright)' : '#ffb3be',
            marginBottom: '22px'
          }}
        >
          {isVictory
            ? 'Ущелину очищено — усі завдання Спілки виконано!'
            : 'Ви втратили всі життя у Summoner’s Rift'}
        </p>

        {/* Зведена статистика вилазки */}
        <div
          style={{
            background: 'rgba(1, 10, 19, 0.82)',
            border: '1px solid rgba(200, 170, 110, 0.35)',
            padding: '16px 20px',
            marginBottom: '24px',
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '12px',
            textAlign: 'left',
            fontSize: '0.86rem'
          }}
        >
          <div>
            <div style={{ color: 'var(--gold-muted)', fontSize: '0.75rem' }}>Сині квести</div>
            <div style={{ fontWeight: 700, color: '#7ef9f0', fontSize: '1rem', marginTop: '2px' }}>
              {result?.completedQuests ?? 0} / {result?.totalQuests ?? 5}
            </div>
          </div>

          <div>
            <div style={{ color: 'var(--gold-muted)', fontSize: '0.75rem' }}>Ворожі чемпіони</div>
            <div style={{ fontWeight: 700, color: '#ff7a8c', fontSize: '1rem', marginTop: '2px' }}>
              {result?.defeatedEnemies ?? 0} / {result?.totalEnemies ?? 5}
            </div>
          </div>

          <div>
            <div style={{ color: 'var(--gold-muted)', fontSize: '0.75rem' }}>Здобуто за рейд</div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontWeight: 700,
                color: '#ffd875',
                fontSize: '1rem',
                marginTop: '2px'
              }}
            >
              <span className="coin-icon" style={{ width: '14px', height: '14px' }} />
              <span>+{result?.coinsEarned ?? 0} монет</span>
            </div>
          </div>

          <div>
            <div style={{ color: 'var(--gold-muted)', fontSize: '0.75rem' }}>Тривалість рейду</div>
            <div style={{ fontWeight: 700, color: 'var(--gold-bright)', fontSize: '1rem', marginTop: '2px' }}>
              {formatDuration(result?.timeSeconds)} (Баланс: {totalCoins})
            </div>
          </div>
        </div>

        {/* Кнопки подальшої дії */}
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`hex-btn ${isVictory ? 'hex-btn-cyan' : 'hex-btn-crimson'}`}
            onClick={() => {
              soundEngine.playDialogClick();
              onPlayAgain();
            }}
            style={{ flex: '1 1 200px' }}
          >
            Новий рейд у Rift
          </button>

          <button
            type="button"
            className="hex-btn"
            onClick={() => {
              soundEngine.playDialogClick();
              onReturnHome();
            }}
            style={{ flex: '1 1 200px' }}
          >
            На Головну сторінку
          </button>
        </div>
      </div>
    </div>
  );
}