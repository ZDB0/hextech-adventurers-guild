import React, { useEffect, useState } from 'react';
import {
  SHOP_SKINS,
  getChampionSquareUrl,
  getChampionSplashUrl,
  getItemIconUrl,
  setDdragonVersion
} from '../utils/ddragon';
import { soundEngine } from '../utils/soundEngine';



const RIOT_REGIONS = [
  { code: 'EUW', label: 'EUW (Західна Європа)' },
  { code: 'EUNE', label: 'EUNE (Північна та Східна Європа)' },
  { code: 'NA', label: 'NA (Північна Америка)' },
  { code: 'KR', label: 'KR (Корея)' },
  { code: 'TR', label: 'TR (Туреччина)' },
  { code: 'BR', label: 'BR (Бразилія)' },
  { code: 'JP', label: 'JP (Японія)' },
  { code: 'OCE', label: 'OCE (Океанія)' },
  { code: 'LAN', label: 'LAN (Латинська Америка Пн.)' },
  { code: 'LAS', label: 'LAS (Латинська Америка Пд.)' }
];

export default function HomePage({ user, onUpdateUser, onOpenShop, onStartGame, onLogout }) {
  const [showRiotModal, setShowRiotModal] = useState(false);
  const [region, setRegion] = useState(user?.riotAccount?.region || 'EUW');
  const [gameName, setGameName] = useState(user?.riotAccount?.gameName || '');
  const [tagLine, setTagLine] = useState(user?.riotAccount?.tagLine || '');
  const [loadingRiot, setLoadingRiot] = useState(false);
  const [riotError, setRiotError] = useState('');
  const [expandedMatchId, setExpandedMatchId] = useState(null);

  const isTutorialActive = Boolean(user?.isNewUser);
  const riotData = user?.riotAccount || null;

  useEffect(() => {
    if (riotData?.ddragonVersion) {
      setDdragonVersion(riotData.ddragonVersion);
    }
  }, [riotData?.ddragonVersion]);

  const activeSkinObj = SHOP_SKINS.find((s) => s.id === user?.selectedSkin) || null;

  // Натискання на центральний магічний кристал Hextech
  const handleCrystalClick = () => {
    soundEngine.playMagicBurst();
    if (isTutorialActive) {
      onUpdateUser({
        ...user,
        isNewUser: false
      });
    }
    onStartGame();
  };

  // Запит до Node.js/Express проксі для отримання реальної статистики Riot API
  const fetchRiotStats = async (targetRegion, targetName, targetTag) => {
    const cleanName = targetName.trim();
    const cleanTag = targetTag.trim().replace(/^#/, '');

    if (!cleanName || !cleanTag) {
      setRiotError('Введіть коректний нікнейм (Game Name) та тег (Tag, наприклад EUW).');
      return;
    }

    setLoadingRiot(true);
    setRiotError('');

    try {
      const response = await fetch(
        `/api/lol/matches/${encodeURIComponent(targetRegion)}/${encodeURIComponent(
          cleanName
        )}/${encodeURIComponent(cleanTag)}`
      );
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Не вдалося завантажити дані гравця з Riot API.');
      }

      if (data.ddragonVersion) {
        setDdragonVersion(data.ddragonVersion);
      }

      soundEngine.playChallengeWin();
      onUpdateUser({
        ...user,
        riotAccount: {
          puuid: data.puuid,
          region: data.region || targetRegion,
          gameName: data.gameName || cleanName,
          tagLine: data.tagLine || cleanTag,
          ddragonVersion: data.ddragonVersion,
          matches: Array.isArray(data.matches) ? data.matches : [],
          recentChampions: Array.isArray(data.recentChampions) ? data.recentChampions : [],
          enemyChampions: Array.isArray(data.enemyChampions) ? data.enemyChampions : [],
          updatedAt: new Date().toLocaleTimeString('uk-UA', {
            hour: '2-digit',
            minute: '2-digit'
          })
        }
      });

      setShowRiotModal(false);
    } catch (err) {
      setRiotError(err.message || 'Помилка з’єднання із сервером Riot Proxy.');
    } finally {
      setLoadingRiot(false);
    }
  };

  const handleRiotFormSubmit = (e) => {
    e.preventDefault();
    fetchRiotStats(region, gameName, tagLine);
  };

  const handleRefreshRiotStats = () => {
    if (!riotData || loadingRiot) return;
    soundEngine.playDialogClick();
    fetchRiotStats(riotData.region, riotData.gameName, riotData.tagLine);
  };

  const handleUnlinkRiot = () => {
    soundEngine.playDialogClick();
    onUpdateUser({
      ...user,
      riotAccount: null
    });
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        width: '100%',
        position: 'relative',
        overflowX: 'hidden',
        paddingBottom: '48px',
        /*
          За бажанням ви можете покласти власний арт пейзажу Рунтерри у:
          client/public/assets/main-bg.jpg
          та додати url('/assets/main-bg.jpg') першим шаром у backgroundImage нижче.
        */
        background:
          'radial-gradient(circle at 50% 24%, #10324a 0%, #071629 48%, #020812 100%)'
      }}
    >
      {/* Декоративний фентезійний пейзаж Рунтерри (гори, шпилі Пілтовера, магічний туман) */}
      <div
        style={{
          position: 'fixed',
          inset: 0,
          pointerEvents: 'none',
          backgroundImage:
            'radial-gradient(circle at 18% 20%, rgba(10, 200, 185, 0.12) 0%, transparent 36%), radial-gradient(circle at 82% 28%, rgba(200, 170, 110, 0.12) 0%, transparent 38%), linear-gradient(180deg, rgba(1, 10, 19, 0.25) 0%, rgba(1, 10, 19, 0.88) 100%)',
          zIndex: 0
        }}
      />

      {/* Силуети гір та хекстек-веж на горизонті */}
      <svg
        viewBox="0 0 1440 360"
        preserveAspectRatio="none"
        style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          width: '100%',
          height: '340px',
          opacity: 0.42,
          pointerEvents: 'none',
          zIndex: 0
        }}
      >
        <polygon points="0,360 0,210 190,115 370,225 560,95 740,215 950,85 1170,205 1440,120 1440,360" fill="#061221" />
        <polygon points="0,360 0,265 260,185 490,275 720,165 980,260 1260,175 1440,240 1440,360" fill="#030a14" />
        <rect x="706" y="105" width="28" height="165" fill="#091b30" />
        <polygon points="700,105 720,65 740,105" fill="#0ac8b9" opacity="0.45" />
      </svg>

      {/* Затемнення фону під час навчального туру новачка */}
      {isTutorialActive && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(1, 5, 12, 0.78)',
            backdropFilter: 'blur(3px)',
            zIndex: 30
          }}
        />
      )}

      {/* =====================================================================
          ВЕРХНЯ ПАНЕЛЬ НАВІГАЦІЇ (HEADER)
         ===================================================================== */}
      <header
        style={{
          position: 'relative',
          zIndex: 20,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '16px',
          padding: '16px 28px',
          background: 'rgba(4, 12, 24, 0.9)',
          borderBottom: '1px solid rgba(200, 170, 110, 0.35)',
          boxShadow: '0 8px 28px rgba(0, 0, 0, 0.65)'
        }}
      >
        {/* Профіль гравця та обраний скін */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div
            style={{
              width: '54px',
              height: '54px',
              borderRadius: '50%',
              border: '2px solid var(--gold-primary)',
              boxShadow: '0 0 16px rgba(200, 170, 110, 0.45)',
              overflow: 'hidden',
              background: 'radial-gradient(circle, #143654, #06101f)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}
          >
            {activeSkinObj ? (
              <img
                src={getChampionSquareUrl(activeSkinObj.id)}
                alt={activeSkinObj.uaName}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : (
              <span
                style={{
                  fontFamily: 'var(--font-display)',
                  fontWeight: 900,
                  fontSize: '1.25rem',
                  color: 'var(--hextech-cyan)'
                }}
              >
                {(user?.characterName || 'A').charAt(0).toUpperCase()}
              </span>
            )}
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span
                className="hex-title"
                style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--gold-bright)' }}
              >
                {user?.characterName || 'Авантюрист'}
              </span>
              <span
                style={{
                  fontSize: '0.72rem',
                  padding: '2px 8px',
                  background: 'rgba(10, 200, 185, 0.16)',
                  border: '1px solid rgba(10, 200, 185, 0.45)',
                  color: '#7ef9f0',
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em'
                }}
              >
                Спілка Авантюристів
              </span>
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--gold-muted)', marginTop: '2px' }}>
              Образ:{' '}
              <strong style={{ color: activeSkinObj ? 'var(--gold-primary)' : 'var(--gold-muted)' }}>
                {activeSkinObj ? `${activeSkinObj.uaName} (${activeSkinObj.enName})` : 'Стандартний авантюрист'}
              </strong>
            </div>
          </div>
        </div>

        {/* Права частина: Баланс монет, Магазин скінів та Вихід */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <div className="coin-badge" title="Ваш баланс золотих монет">
            <span className="coin-icon" />
            <span>{user?.coins ?? 0} монет</span>
          </div>

          <button
            type="button"
            className="hex-btn"
            onClick={() => {
              soundEngine.playDialogClick();
              onOpenShop();
            }}
          >
            Магазин скінів
          </button>

          <button
            type="button"
            className="hex-btn hex-btn-crimson"
            onClick={() => {
              soundEngine.playDialogClick();
              onLogout();
            }}
            style={{ padding: '11px 16px', fontSize: '0.82rem' }}
          >
            Вийти
          </button>
        </div>
      </header>

      {/* =====================================================================
          ОСНОВНИЙ КОНТЕНТ: ЦЕНТРАЛЬНИЙ КРИСТАЛ + ДОШКА СТАТИСТИКИ
         ===================================================================== */}
      <main
        style={{
          position: 'relative',
          zIndex: isTutorialActive ? 40 : 10,
          maxWidth: '1220px',
          margin: '0 auto',
          padding: '28px 20px 0'
        }}
      >
        {/* СЕКЦІЯ МАГІЧНОГО КРИСТАЛА HEXTECH */}
        <section
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            marginBottom: '38px',
            position: 'relative'
          }}
        >
          <p
            style={{
              fontSize: '0.78rem',
              letterSpacing: '0.22em',
              textTransform: 'uppercase',
              color: 'var(--hextech-cyan)',
              fontWeight: 700,
              marginBottom: '6px'
            }}
          >
            Портал Ущелини Прикликачів
          </p>
          <h1 className="hex-title" style={{ fontSize: 'clamp(1.6rem, 3.2vw, 2.35rem)' }}>
            Магічний Кристал Hextech
          </h1>

          {/* Інтерактивний кристал у центрі */}
          <div
            onClick={handleCrystalClick}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') handleCrystalClick();
            }}
            title="Натисніть на кристал, щоб вирушити у Summoner's Rift"
            style={{
              marginTop: '20px',
              width: '190px',
              height: '220px',
              cursor: 'pointer',
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: '50%',
              background: isTutorialActive
                ? 'radial-gradient(circle, rgba(10, 200, 185, 0.48) 0%, rgba(10, 200, 185, 0.08) 65%, transparent 75%)'
                : 'radial-gradient(circle, rgba(10, 200, 185, 0.28) 0%, transparent 70%)',
              boxShadow: isTutorialActive
                ? '0 0 65px rgba(10, 200, 185, 0.95), 0 0 110px rgba(200, 170, 110, 0.6)'
                : '0 0 36px rgba(10, 200, 185, 0.35)',
              transition: 'transform 0.25s ease, box-shadow 0.25s ease'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'scale(1.07)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'scale(1)';
            }}
          >
            {/* SVG-графіка кристала Hextech */}
            <svg width="146" height="190" viewBox="0 0 146 190">
              <defs>
                <linearGradient id="hexCrystalLeft" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#a6fff8" />
                  <stop offset="50%" stopColor="#0ac8b9" />
                  <stop offset="100%" stopColor="#044b66" />
                </linearGradient>
                <linearGradient id="hexCrystalRight" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#35e8da" />
                  <stop offset="55%" stopColor="#037a94" />
                  <stop offset="100%" stopColor="#022538" />
                </linearGradient>
                <linearGradient id="hexGoldFrame" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#f0e6d2" />
                  <stop offset="50%" stopColor="#c8aa6e" />
                  <stop offset="100%" stopColor="#785a28" />
                </linearGradient>
              </defs>

              {/* Зовнішні рунічні дуги */}
              <circle
                cx="73"
                cy="95"
                r="66"
                fill="none"
                stroke="url(#hexGoldFrame)"
                strokeWidth="2"
                strokeDasharray="16 8"
                opacity="0.85"
              />
              <circle
                cx="73"
                cy="95"
                r="56"
                fill="none"
                stroke="#0ac8b9"
                strokeWidth="1.2"
                opacity="0.65"
              />

              {/* Ліва грань кристала */}
              <polygon
                points="73,14 34,62 42,134 73,176"
                fill="url(#hexCrystalLeft)"
                stroke="#d6fffb"
                strokeWidth="1.5"
              />
              {/* Права грань кристала */}
              <polygon
                points="73,14 112,62 104,134 73,176"
                fill="url(#hexCrystalRight)"
                stroke="#7ef9f0"
                strokeWidth="1.5"
              />
              {/* Центральне сяюче ядро */}
              <polygon
                points="73,44 54,78 73,144 92,78"
                fill="rgba(255, 255, 255, 0.42)"
              />
              {/* Золоті хекстек-кріплення зверху та знизу */}
              <polygon points="73,6 63,24 73,30 83,24" fill="url(#hexGoldFrame)" />
              <polygon points="73,184 63,166 73,160 83,166" fill="url(#hexGoldFrame)" />
            </svg>
          </div>

          {/* Навчальна підказка для нового користувача */}
          {isTutorialActive ? (
            <div
              className="hex-panel animate-banner-slam"
              style={{
                marginTop: '18px',
                padding: '18px 26px',
                maxWidth: '460px',
                borderColor: 'var(--hextech-cyan)',
                boxShadow: '0 0 32px rgba(10, 200, 185, 0.55)'
              }}
            >
              <div
                style={{
                  fontSize: '0.75rem',
                  textTransform: 'uppercase',
                  letterSpacing: '0.16em',
                  color: 'var(--hextech-cyan)',
                  fontWeight: 700,
                  marginBottom: '6px'
                }}
              >
                Перший контракт Спілки
              </div>
              <p style={{ fontSize: '1.02rem', fontWeight: 600, color: 'var(--gold-bright)' }}>
                Натисніть на кристал, щоб відправитися на своє перше завдання
              </p>
            </div>
          ) : (
            <div style={{ marginTop: '14px' }}>
              <button
                type="button"
                className="hex-btn hex-btn-cyan pulse-cyan"
                onClick={handleCrystalClick}
              >
                Увійти в Summoner&apos;s Rift
              </button>
            </div>
          )}
        </section>

        {/* ===================================================================
            ДОШКА СТАТИСТИКИ (RIOT ID & MATCH HISTORY)
           =================================================================== */}
        <section className="hex-panel" style={{ padding: '26px 28px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '14px',
              paddingBottom: '18px',
              borderBottom: '1px solid rgba(200, 170, 110, 0.25)'
            }}
          >
            <div>
              <h2 className="hex-title" style={{ fontSize: '1.3rem' }}>
                Дошка статистики прикликача
              </h2>
              <p style={{ fontSize: '0.84rem', color: 'var(--gold-muted)', marginTop: '4px' }}>
                {riotData
                  ? `Прив’язаний профіль: ${riotData.gameName}#${riotData.tagLine} (${riotData.region}) • Оновлено о ${riotData.updatedAt}`
                  : 'Підключіть свій акаунт League of Legends, щоб бачити історію матчів і реальних ворогів у грі'}
              </p>
            </div>

            {riotData && (
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="hex-btn hex-btn-cyan"
                  onClick={handleRefreshRiotStats}
                  disabled={loadingRiot}
                  style={{ padding: '9px 16px', fontSize: '0.82rem' }}
                >
                  {loadingRiot ? 'Оновлення...' : 'Оновити матчі'}
                </button>
                <button
                  type="button"
                  className="hex-btn"
                  onClick={() => {
                    soundEngine.playDialogClick();
                    setRiotError('');
                    setShowRiotModal(true);
                  }}
                  style={{ padding: '9px 16px', fontSize: '0.82rem' }}
                >
                  Змінити Riot ID
                </button>
                <button
                  type="button"
                  className="hex-btn hex-btn-crimson"
                  onClick={handleUnlinkRiot}
                  style={{ padding: '9px 14px', fontSize: '0.82rem' }}
                >
                  Відв’язати
                </button>
              </div>
            )}
          </div>

          {/* СТАН 1: Riot ID НЕ прив'язаний — порожня дошка з кнопкою "Прив'язати Riot ID" */}
          {!riotData ? (
            <div
              style={{
                padding: '46px 20px',
                textAlign: 'center',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '14px'
              }}
            >
              <div
                style={{
                  width: '62px',
                  height: '62px',
                  borderRadius: '50%',
                  border: '1px dashed var(--gold-dark)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--gold-muted)',
                  fontFamily: 'var(--font-display)',
                  fontSize: '1.4rem'
                }}
              >
                LoL
              </div>
              <div style={{ maxWidth: '480px' }}>
                <h3
                  className="hex-title"
                  style={{ fontSize: '1.08rem', color: 'var(--gold-primary)', marginBottom: '6px' }}
                >
                  Статистика матчів поки що порожня
                </h3>
                <p style={{ fontSize: '0.88rem', color: 'var(--gold-muted)', lineHeight: 1.5 }}>
                  Прив’яжіть свій <strong>Riot ID</strong> (Нікнейм та Тег), щоб завантажити останні матчі,
                  улюблених чемпіонів та битися проти ваших справжніх суперників на мапі Ущелини.
                </p>
              </div>
              <button
                type="button"
                className="hex-btn hex-btn-cyan"
                onClick={() => {
                  soundEngine.playDialogClick();
                  setRiotError('');
                  setShowRiotModal(true);
                }}
                style={{ marginTop: '6px' }}
              >
                Прив&apos;язати Riot ID
              </button>
            </div>
          ) : (
            /* СТАН 2: Riot ID прив'язаний — Recently Played Champions + Match History */
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'minmax(260px, 310px) 1fr',
                gap: '24px',
                marginTop: '22px'
              }}
            >
              {/* Ліва колонка: Recently Played Champions (Топ-3) */}
              <div
                style={{
                  background: 'rgba(2, 10, 20, 0.72)',
                  border: '1px solid rgba(120, 90, 40, 0.4)',
                  padding: '18px'
                }}
              >
                <h3
                  className="hex-title"
                  style={{ fontSize: '0.95rem', color: 'var(--gold-primary)', marginBottom: '14px' }}
                >
                  Recently Played Champions
                </h3>

                {riotData.recentChampions && riotData.recentChampions.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    {riotData.recentChampions.map((champ) => (
                      <div
                        key={champ.championName}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '12px',
                          padding: '10px',
                          background: 'rgba(10, 24, 46, 0.65)',
                          border: '1px solid rgba(200, 170, 110, 0.2)'
                        }}
                      >
                        <img
                          src={getChampionSquareUrl(champ.championName, riotData.ddragonVersion)}
                          alt={champ.championName}
                          style={{
                            width: '46px',
                            height: '46px',
                            borderRadius: '50%',
                            border: '1px solid var(--gold-primary)',
                            flexShrink: 0
                          }}
                        />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              marginBottom: '4px'
                            }}
                          >
                            <span style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--gold-bright)' }}>
                              {champ.championName}
                            </span>
                            <span
                              style={{
                                fontWeight: 700,
                                fontSize: '0.84rem',
                                color: 'var(--hextech-cyan)'
                              }}
                            >
                              {champ.percentage}%
                            </span>
                          </div>

                          <div
                            style={{
                              width: '100%',
                              height: '5px',
                              background: '#050e1c',
                              overflow: 'hidden',
                              marginBottom: '5px'
                            }}
                          >
                            <div
                              style={{
                                width: `${champ.percentage}%`,
                                height: '100%',
                                background: 'linear-gradient(90deg, #0397ab, #0ac8b9)'
                              }}
                            />
                          </div>

                          <div style={{ fontSize: '0.75rem', color: 'var(--gold-muted)' }}>
                            Ігор: {champ.games} • Перемог: {champ.wins}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p style={{ fontSize: '0.84rem', color: 'var(--gold-muted)' }}>
                    Недостатньо зіграних матчів для підрахунку статистики чемпіонів.
                  </p>
                )}

                {/* Блок синхронізованих ворогів для Summoner's Rift */}
                {riotData.enemyChampions && riotData.enemyChampions.length > 0 && (
                  <div
                    style={{
                      marginTop: '20px',
                      paddingTop: '14px',
                      borderTop: '1px solid rgba(120, 90, 40, 0.35)'
                    }}
                  >
                    <div
                      style={{
                        fontSize: '0.76rem',
                        textTransform: 'uppercase',
                        letterSpacing: '0.08em',
                        color: 'var(--crimson-accent)',
                        fontWeight: 700,
                        marginBottom: '10px'
                      }}
                    >
                      Останні вороги (Активні в рейді):
                    </div>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      {riotData.enemyChampions.map((enemy) => (
                        <div
                          key={enemy.id}
                          title={enemy.name}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '4px 8px',
                            background: 'rgba(61, 18, 25, 0.65)',
                            border: '1px solid rgba(232, 64, 87, 0.45)',
                            fontSize: '0.76rem'
                          }}
                        >
                          <img
                            src={getChampionSquareUrl(enemy.id, riotData.ddragonVersion)}
                            alt={enemy.name}
                            style={{ width: '22px', height: '22px', borderRadius: '50%' }}
                          />
                          <span>{enemy.name}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Права колонка: Історія матчів (Match History) */}
              <div>
                <h3
                  className="hex-title"
                  style={{ fontSize: '0.95rem', color: 'var(--gold-primary)', marginBottom: '14px' }}
                >
                  Історія останніх матчів ({riotData.matches?.length || 0})
                </h3>

                {riotData.matches && riotData.matches.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {riotData.matches.map((m) => {
                      const isWin = Boolean(m.win);
                      const isExpanded = expandedMatchId === m.matchId;
                      const kdaRatio =
                        m.deaths === 0
                          ? 'Perfect'
                          : ((m.kills + m.assists) / m.deaths).toFixed(2);

                      return (
                        <div
                          key={m.matchId}
                          onClick={() => setExpandedMatchId(isExpanded ? null : m.matchId)}
                          style={{
                            cursor: 'pointer',
                            background: isWin
                              ? 'linear-gradient(90deg, rgba(10, 50, 77, 0.72) 0%, rgba(7, 20, 38, 0.9) 100%)'
                              : 'linear-gradient(90deg, rgba(66, 18, 27, 0.72) 0%, rgba(24, 10, 16, 0.9) 100%)',
                            borderLeft: `4px solid ${isWin ? '#0ac8b9' : '#e84057'}`,
                            borderTop: '1px solid rgba(200, 170, 110, 0.2)',
                            borderRight: '1px solid rgba(200, 170, 110, 0.2)',
                            borderBottom: '1px solid rgba(200, 170, 110, 0.2)',
                            padding: '12px 16px',
                            transition: 'transform 0.15s ease'
                          }}
                        >
                          <div
                            style={{
                              display: 'grid',
                              gridTemplateColumns: 'auto 1.1fr 0.9fr 1.4fr 0.9fr',
                              alignItems: 'center',
                              gap: '14px'
                            }}
                          >
                            {/* Портрет чемпіона та рівень */}
                            <div style={{ position: 'relative', width: '52px', height: '52px' }}>
                              <img
                                src={getChampionSquareUrl(m.championName, riotData.ddragonVersion)}
                                alt={m.championName}
                                style={{
                                  width: '52px',
                                  height: '52px',
                                  borderRadius: '50%',
                                  border: `2px solid ${isWin ? '#0ac8b9' : '#e84057'}`
                                }}
                              />
                              <span
                                style={{
                                  position: 'absolute',
                                  bottom: '-2px',
                                  right: '-2px',
                                  background: '#010a13',
                                  border: '1px solid var(--gold-primary)',
                                  color: 'var(--gold-bright)',
                                  fontSize: '0.7rem',
                                  fontWeight: 700,
                                  padding: '1px 5px',
                                  borderRadius: '8px'
                                }}
                              >
                                {m.champLevel}
                              </span>
                            </div>

                            {/* Статус Перемога/Поразка та режим */}
                            <div>
                              <div
                                style={{
                                  fontFamily: 'var(--font-display)',
                                  fontWeight: 800,
                                  fontSize: '0.95rem',
                                  color: isWin ? '#5ef2e6' : '#ff6b80',
                                  letterSpacing: '0.06em'
                                }}
                              >
                                {isWin ? 'ПЕРЕМОГА' : 'ПОРАЗКА'}
                              </div>
                              <div style={{ fontSize: '0.8rem', color: 'var(--gold-bright)', fontWeight: 600 }}>
                                {m.championName}
                              </div>
                              <div style={{ fontSize: '0.73rem', color: 'var(--gold-muted)' }}>
                                {m.gameMode}
                              </div>
                            </div>

                            {/* K / D / A */}
                            <div>
                              <div style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--gold-bright)' }}>
                                {m.kills} / <span style={{ color: '#ff6b80' }}>{m.deaths}</span> / {m.assists}
                              </div>
                              <div style={{ fontSize: '0.74rem', color: 'var(--gold-muted)' }}>
                                {kdaRatio} KDA
                              </div>
                            </div>

                            {/* Слоти предметів (item0 - item6) */}
                            <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                              {(m.items || []).map((itemId, idx) => {
                                const itemUrl = getItemIconUrl(itemId, riotData.ddragonVersion);
                                const isTrinket = idx === 6;
                                return (
                                  <div
                                    key={idx}
                                    style={{
                                      width: isTrinket ? '24px' : '28px',
                                      height: isTrinket ? '24px' : '28px',
                                      borderRadius: isTrinket ? '50%' : '3px',
                                      background: 'rgba(1, 10, 19, 0.85)',
                                      border: '1px solid rgba(120, 90, 40, 0.5)',
                                      overflow: 'hidden'
                                    }}
                                  >
                                    {itemUrl && (
                                      <img
                                        src={itemUrl}
                                        alt={`Item ${itemId}`}
                                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                      />
                                    )}
                                  </div>
                                );
                              })}
                            </div>

                            {/* CS, Золото, Карта, Тривалість і Дата */}
                            <div style={{ textAlign: 'right', fontSize: '0.76rem' }}>
                              <div style={{ color: '#ffd875', fontWeight: 700 }}>
                                {(m.goldEarned || 0).toLocaleString('uk-UA')} золота
                              </div>
                              <div style={{ color: 'var(--gold-bright)' }}>{m.cs} CS</div>
                              <div style={{ color: 'var(--gold-muted)', marginTop: '2px' }}>
                                {m.duration} • {m.date}
                              </div>
                            </div>
                          </div>

                          {/* Розгорнута інформація при кліку на рядок матчу */}
                          {isExpanded && (
                            <div
                              style={{
                                marginTop: '10px',
                                paddingTop: '10px',
                                borderTop: '1px dashed rgba(200, 170, 110, 0.3)',
                                display: 'flex',
                                justifyContent: 'space-between',
                                flexWrap: 'wrap',
                                gap: '12px',
                                fontSize: '0.78rem',
                                color: 'var(--gold-muted)'
                              }}
                            >
                              <span>
                                Мапа: <strong style={{ color: 'var(--gold-bright)' }}>{m.mapName}</strong>
                              </span>
                              <span>
                                ID матчу: <strong style={{ color: 'var(--gold-bright)' }}>{m.matchId}</strong>
                              </span>
                              <span>
                                Співвідношення KDA:{' '}
                                <strong style={{ color: 'var(--hextech-cyan)' }}>{kdaRatio}</strong>
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p style={{ fontSize: '0.88rem', color: 'var(--gold-muted)' }}>
                    Для цього Riot ID не знайдено недавніх матчів.
                  </p>
                )}
              </div>
            </div>
          )}
        </section>
      </main>

      {/* =====================================================================
          МОДАЛЬНЕ ВІКНО ПРИВ'ЯЗКИ RIOT ID
         ===================================================================== */}
      {showRiotModal && (
        <div
          className="modal-backdrop"
          onClick={() => {
            if (!loadingRiot) setShowRiotModal(false);
          }}
        >
          <div
            className="hex-panel"
            onClick={(e) => e.stopPropagation()}
            style={{ width: '100%', maxWidth: '460px', padding: '28px 30px' }}
          >
            <h2 className="hex-title" style={{ fontSize: '1.3rem', marginBottom: '6px' }}>
              Прив&apos;язати Riot ID
            </h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--gold-muted)', marginBottom: '18px' }}>
              Вкажіть сервер, ігровий нікнейм та тег (наприклад, <strong>Faker</strong> та тег{' '}
              <strong>KR1</strong>):
            </p>

            <form onSubmit={handleRiotFormSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label
                  htmlFor="riot-region"
                  style={{
                    display: 'block',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.08em',
                    color: 'var(--gold-primary)',
                    marginBottom: '6px'
                  }}
                >
                  Регіон сервера
                </label>
                <select
                  id="riot-region"
                  className="hex-input"
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  disabled={loadingRiot}
                >
                  {RIOT_REGIONS.map((r) => (
                    <option key={r.code} value={r.code} style={{ background: '#091428', color: '#f0e6d2' }}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1.6fr 1fr', gap: '10px' }}>
                <div>
                  <label
                    htmlFor="riot-gamename"
                    style={{
                      display: 'block',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      letterSpacing: '0.08em',
                      color: 'var(--gold-primary)',
                      marginBottom: '6px'
                    }}
                  >
                    Game Name (Нік)
                  </label>
                  <input
                    id="riot-gamename"
                    type="text"
                    className="hex-input"
                    placeholder="Напр. Summoner"
                    value={gameName}
                    onChange={(e) => setGameName(e.target.value)}
                    disabled={loadingRiot}
                    autoFocus
                  />
                </div>

                <div>
                  <label
                    htmlFor="riot-tagline"
                    style={{
                      display: 'block',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      letterSpacing: '0.08em',
                      color: 'var(--gold-primary)',
                      marginBottom: '6px'
                    }}
                  >
                    Tag (#Тег)
                  </label>
                  <input
                    id="riot-tagline"
                    type="text"
                    className="hex-input"
                    placeholder="Напр. EUW"
                    value={tagLine}
                    onChange={(e) => setTagLine(e.target.value)}
                    disabled={loadingRiot}
                    maxLength={8}
                  />
                </div>
              </div>

              {riotError && (
                <div
                  style={{
                    padding: '10px 12px',
                    background: 'rgba(92, 22, 34, 0.8)',
                    border: '1px solid var(--crimson-accent)',
                    color: '#ffd6dc',
                    fontSize: '0.83rem',
                    lineHeight: 1.4
                  }}
                >
                  {riotError}
                </div>
              )}

              <div style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
                <button
                  type="submit"
                  className="hex-btn hex-btn-cyan"
                  disabled={loadingRiot}
                  style={{ flex: 1 }}
                >
                  {loadingRiot ? 'Завантаження з Riot API...' : 'Підтвердити'}
                </button>
                <button
                  type="button"
                  className="hex-btn"
                  onClick={() => setShowRiotModal(false)}
                  disabled={loadingRiot}
                >
                  Скасувати
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}