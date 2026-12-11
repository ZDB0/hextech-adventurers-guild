import React, { useEffect, useRef, useState } from 'react';
import {
  FALLBACK_ENEMY_CHAMPIONS,
  SHOP_SKINS,
  getChampionSquareUrl,
  getDdragonVersion
} from '../utils/ddragon';
import {
  BLUE_FOUNTAIN_SPAWN,
  RED_NEXUS_POS,
  RIFT_SIZE,
  generateRiftEntities,
  renderRiftBackground,
  resolveMapMovement
} from '../utils/riftMapData';
import { soundEngine } from '../utils/soundEngine';
import MinesweeperModal from './MinesweeperModal';



const CANVAS_SIZE = 680;
const PLAYER_SPEED = 235; // одиниць координат мапи (0..1000) за секунду
const INTERACTION_RADIUS = 34;
const MAX_LIVES = 3;

function buildRaidEnemies(user) {
  const realEnemies = Array.isArray(user?.riotAccount?.enemyChampions)
    ? user.riotAccount.enemyChampions
    : [];

  const chosen = [];
  const usedIds = new Set();

  for (const enemy of realEnemies) {
    if (enemy?.id && !usedIds.has(enemy.id) && chosen.length < 5) {
      usedIds.add(enemy.id);
      chosen.push({
        id: enemy.id,
        name: enemy.name || enemy.id
      });
    }
  }

  if (chosen.length < 5) {
    const shuffledFallback = [...FALLBACK_ENEMY_CHAMPIONS].sort(() => Math.random() - 0.5);
    for (const fb of shuffledFallback) {
      if (!usedIds.has(fb.id) && chosen.length < 5) {
        usedIds.add(fb.id);
        chosen.push(fb);
      }
    }
  }

  return chosen;
}

export default function RiftGame({ user, onEarnCoins, onFinishRaid, onExitToHome }) {
  const ddragonVersion = user?.riotAccount?.ddragonVersion || getDdragonVersion();
  const activeSkin = SHOP_SKINS.find((s) => s.id === user?.selectedSkin) || null;

  // Ініціалізація 5 синіх квестів та 5 червоних ворогів на прохідних ділянках Summoner's Rift
  const [entities, setEntities] = useState(() => {
    const enemiesList = buildRaidEnemies(user);
    return generateRiftEntities(enemiesList, 5);
  });

  const [lives, setLives] = useState(MAX_LIVES);
  const [coinsEarned, setCoinsEarned] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [activeChallenge, setActiveChallenge] = useState(null);
  const [statusBanner, setStatusBanner] = useState(
    'Досліджуйте Ущелину за допомогою W A S D. Знешкодьте 5 аномалій та 5 ворогів!'
  );

  // Refs для плавного ігрового циклу 60 FPS на Canvas
  const canvasRef = useRef(null);
  const playerPosRef = useRef({ ...BLUE_FOUNTAIN_SPAWN });
  const keysPressedRef = useRef({});
  const entitiesRef = useRef(entities);
  const activeChallengeRef = useRef(activeChallenge);
  const cooldownUntilRef = useRef(0);
  const raidFinishedRef = useRef(false);
  const imagesCacheRef = useRef({});

  useEffect(() => {
    entitiesRef.current = entities;
  }, [entities]);

  useEffect(() => {
    activeChallengeRef.current = activeChallenge;
  }, [activeChallenge]);

  // Попереднє завантаження портретів чемпіонів для відмальовки на Canvas
  useEffect(() => {
    const idsToLoad = new Set();
    if (activeSkin?.id) idsToLoad.add(activeSkin.id);
    entities.enemies.forEach((enemy) => {
      if (enemy.championId) idsToLoad.add(enemy.championId);
    });

    idsToLoad.forEach((champId) => {
      if (imagesCacheRef.current[champId]) return;
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = getChampionSquareUrl(champId, ddragonVersion);
      img.onload = () => {
        imagesCacheRef.current[champId] = img;
      };
    });
  }, [activeSkin, entities.enemies, ddragonVersion]);

  // Таймер рейду (зупиняється під час активного Сапера)
  useEffect(() => {
    if (activeChallenge || raidFinishedRef.current) return;
    const timer = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [activeChallenge]);

  // Перевірка глобальної перемоги (усі 5 синіх квестів + усі 5 червоних ворогів виконані)
  useEffect(() => {
    if (raidFinishedRef.current) return;
    const completedQuests = entities.quests.filter((q) => q.completed).length;
    const defeatedEnemies = entities.enemies.filter((e) => e.defeated).length;

    if (
      completedQuests === entities.quests.length &&
      defeatedEnemies === entities.enemies.length
    ) {
      raidFinishedRef.current = true;
      setTimeout(() => {
        onFinishRaid({
          isVictory: true,
          completedQuests,
          defeatedEnemies,
          totalQuests: entities.quests.length,
          totalEnemies: entities.enemies.length,
          coinsEarned,
          timeSeconds: elapsedSeconds
        });
      }, 450);
    }
  }, [entities, coinsEarned, elapsedSeconds, onFinishRaid]);

  // Обробка натискань клавіш WASD та стрілок (через e.code працює на будь-якій розкладці)
  useEffect(() => {
    const moveCodes = new Set([
      'KeyW',
      'KeyA',
      'KeyS',
      'KeyD',
      'ArrowUp',
      'ArrowLeft',
      'ArrowDown',
      'ArrowRight'
    ]);

    const handleKeyDown = (e) => {
      if (moveCodes.has(e.code)) {
        e.preventDefault();
        if (!activeChallengeRef.current && !raidFinishedRef.current) {
          keysPressedRef.current[e.code] = true;
        }
      }
    };

    const handleKeyUp = (e) => {
      if (moveCodes.has(e.code)) {
        delete keysPressedRef.current[e.code];
      }
    };

    const handleBlur = () => {
      keysPressedRef.current = {};
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, []);

  // Головний цикл оновлення фізики руху та відмальовки Summoner's Rift
  useEffect(() => {
    let animationFrameId;
    let lastTime = performance.now();

    const loop = (now) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      // 1. Оновлення позиції гравця, якщо не відкрито модальне вікно Сапера
      if (!activeChallengeRef.current && !raidFinishedRef.current) {
        const keys = keysPressedRef.current;
        let dx = 0;
        let dy = 0;

        if (keys.KeyW || keys.ArrowUp) dy -= 1;
        if (keys.KeyS || keys.ArrowDown) dy += 1;
        if (keys.KeyA || keys.ArrowLeft) dx -= 1;
        if (keys.KeyD || keys.ArrowRight) dx += 1;

        if (dx !== 0 || dy !== 0) {
          const len = Math.hypot(dx, dy);
          dx /= len;
          dy /= len;

          const currentPos = playerPosRef.current;
          const nextX = currentPos.x + dx * PLAYER_SPEED * dt;
          const nextY = currentPos.y + dy * PLAYER_SPEED * dt;

          const resolved = resolveMapMovement(currentPos.x, currentPos.y, nextX, nextY, 13);
          playerPosRef.current = resolved;
        }

        // 2. Перевірка зіткнення із синіми квестами та червоними ворогами
        if (now >= cooldownUntilRef.current) {
          const { x: px, y: py } = playerPosRef.current;
          const currentEntities = entitiesRef.current;

          const hitQuest = currentEntities.quests.find(
            (q) => !q.completed && Math.hypot(px - q.x, py - q.y) <= INTERACTION_RADIUS
          );

          const hitEnemy = !hitQuest
            ? currentEntities.enemies.find(
                (en) => !en.defeated && Math.hypot(px - en.x, py - en.y) <= INTERACTION_RADIUS
              )
            : null;

          const triggered = hitQuest || hitEnemy;
          if (triggered) {
            keysPressedRef.current = {};
            soundEngine.playDialogClick();
            setActiveChallenge(triggered);
          }
        }
      }

      // 3. Рендер сцени на Canvas
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        const scale = CANVAS_SIZE / RIFT_SIZE;

        // Фон Summoner's Rift (лінії, річка, ліс, бази)
        renderRiftBackground(ctx, CANVAS_SIZE);

        const pulse = 0.5 + 0.5 * Math.sin(now / 260);
        const currentEntities = entitiesRef.current;

        // Відмальовка 5 синіх кружечків (квестів)
        for (const quest of currentEntities.quests) {
          if (quest.completed) continue;
          const qx = quest.x * scale;
          const qy = quest.y * scale;

          ctx.save();
          // Пульсуюча аура квесту
          ctx.beginPath();
          ctx.arc(qx, qy, (18 + pulse * 6) * scale, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(10, 200, 185, 0.24)';
          ctx.fill();

          // Основний синій кружечок
          ctx.beginPath();
          ctx.arc(qx, qy, 13 * scale, 0, Math.PI * 2);
          ctx.fillStyle = '#0ac8b9';
          ctx.fill();
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = '#e0fffc';
          ctx.stroke();

          // Символ квесту "?"
          ctx.fillStyle = '#010a13';
          ctx.font = `900 ${Math.round(13 * scale)}px Montserrat, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('!', qx, qy + 0.5);
          ctx.restore();
        }

        // Відмальовка 5 червоних кружечків (ворожих чемпіонів)
        for (const enemy of currentEntities.enemies) {
          if (enemy.defeated) continue;
          const ex = enemy.x * scale;
          const ey = enemy.y * scale;
          const radius = 16 * scale;

          ctx.save();
          // Ворожа багряна аура
          ctx.beginPath();
          ctx.arc(ex, ey, (21 + pulse * 6) * scale, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(232, 64, 87, 0.28)';
          ctx.fill();

          // Портрет ворожого чемпіона всередині червоного кружечка
          const champImg = imagesCacheRef.current[enemy.championId];
          if (champImg) {
            ctx.beginPath();
            ctx.arc(ex, ey, radius, 0, Math.PI * 2);
            ctx.closePath();
            ctx.clip();
            ctx.drawImage(champImg, ex - radius, ey - radius, radius * 2, radius * 2);
          } else {
            ctx.beginPath();
            ctx.arc(ex, ey, radius, 0, Math.PI * 2);
            ctx.fillStyle = '#e84057';
            ctx.fill();
          }
          ctx.restore();

          // Червона бойова рамка навколо ворога
          ctx.save();
          ctx.beginPath();
          ctx.arc(ex, ey, radius, 0, Math.PI * 2);
          ctx.lineWidth = 3;
          ctx.strokeStyle = '#ff3b56';
          ctx.shadowColor = '#e84057';
          ctx.shadowBlur = 10;
          ctx.stroke();
          ctx.restore();
        }

        // Відмальовка гравця (білий світловий кружечок + обраний скін за наявності)
        const px = playerPosRef.current.x * scale;
        const py = playerPosRef.current.y * scale;
        const playerRadius = 14 * scale;

        ctx.save();
        // Зовнішнє біло-бірюзове сяйво гравця
        ctx.beginPath();
        ctx.arc(px, py, (20 + pulse * 4) * scale, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
        ctx.fill();

        const skinImg = activeSkin?.id ? imagesCacheRef.current[activeSkin.id] : null;
        if (skinImg) {
          ctx.beginPath();
          ctx.arc(px, py, playerRadius, 0, Math.PI * 2);
          ctx.closePath();
          ctx.clip();
          ctx.drawImage(
            skinImg,
            px - playerRadius,
            py - playerRadius,
            playerRadius * 2,
            playerRadius * 2
          );
          ctx.restore();

          ctx.save();
          ctx.beginPath();
          ctx.arc(px, py, playerRadius, 0, Math.PI * 2);
          ctx.lineWidth = 3.2;
          ctx.strokeStyle = '#ffffff';
          ctx.shadowColor = '#ffffff';
          ctx.shadowBlur = 14;
          ctx.stroke();
          ctx.restore();
        } else {
          // Класичний яскравий білий кружечок гравця
          ctx.beginPath();
          ctx.arc(px, py, playerRadius, 0, Math.PI * 2);
          ctx.fillStyle = '#ffffff';
          ctx.shadowColor = '#ffffff';
          ctx.shadowBlur = 16;
          ctx.fill();
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = '#0ac8b9';
          ctx.stroke();
          ctx.restore();
        }
      }

      animationFrameId = requestAnimationFrame(loop);
    };

    animationFrameId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animationFrameId);
  }, [activeSkin]);

  // Перемога в міні-грі Сапер (синій квест або червоний ворог)
  const handleChallengeWin = () => {
    if (!activeChallenge) return;
    const isQuest = activeChallenge.type === 'quest';
    const reward = isQuest ? 2 : 4;

    setCoinsEarned((prev) => prev + reward);
    onEarnCoins(reward);

    if (isQuest) {
      setEntities((prev) => ({
        ...prev,
        quests: prev.quests.map((q) =>
          q.id === activeChallenge.id ? { ...q, completed: true } : q
        )
      }));
      setStatusBanner(`Квест виконано! Отримано +${reward} золотих монет.`);
    } else {
      setEntities((prev) => ({
        ...prev,
        enemies: prev.enemies.map((en) =>
          en.id === activeChallenge.id ? { ...en, defeated: true } : en
        )
      }));
      setStatusBanner(
        `Ворога ${activeChallenge.championName} переможено! Отримано +${reward} золотих монет.`
      );
    }

    cooldownUntilRef.current = performance.now() + 900;
    setActiveChallenge(null);
  };

  // Поразка в міні-грі Сапер (підрив на міні)
  const handleChallengeLose = () => {
    const nextLives = lives - 1;
    setLives(nextLives);
    cooldownUntilRef.current = performance.now() + 1800;

    const currentCompletedQuests = entities.quests.filter((q) => q.completed).length;
    const currentDefeatedEnemies = entities.enemies.filter((e) => e.defeated).length;
    const challengeLabel =
      activeChallenge?.type === 'quest'
        ? activeChallenge.title
        : `Бій проти ${activeChallenge?.championName}`;

    setActiveChallenge(null);

    if (nextLives <= 0 && !raidFinishedRef.current) {
      raidFinishedRef.current = true;
      onFinishRaid({
        isVictory: false,
        completedQuests: currentCompletedQuests,
        defeatedEnemies: currentDefeatedEnemies,
        totalQuests: entities.quests.length,
        totalEnemies: entities.enemies.length,
        coinsEarned,
        timeSeconds: elapsedSeconds
      });
    } else {
      setStatusBanner(
        `Ви підірвалися на хекстек-міні (${challengeLabel})! Залишилось життів: ${nextLives}/${MAX_LIVES}.`
      );
    }
  };

  // Відступ із Сапера без втрати життя (гравець відходить назад)
  const handleChallengeCancel = () => {
    cooldownUntilRef.current = performance.now() + 1800;
    setActiveChallenge(null);
    setStatusBanner('Ви тактично відступили від цілі. Можете повернутися до неї пізніше.');
  };

  const completedQuestsCount = entities.quests.filter((q) => q.completed).length;
  const defeatedEnemiesCount = entities.enemies.filter((e) => e.defeated).length;

  const formatTime = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        width: '100%',
        padding: '18px 22px',
        background:
          'radial-gradient(circle at 50% 25%, #0d2638 0%, #050f1c 58%, #01060d 100%)',
        display: 'flex',
        flexDirection: 'column',
        gap: '16px'
      }}
    >
      {/* Верхня панель стану рейду */}
      <header
        className="hex-panel"
        style={{
          maxWidth: '1160px',
          width: '100%',
          margin: '0 auto',
          padding: '14px 22px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '14px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
          <div>
            <div
              style={{
                fontSize: '0.72rem',
                textTransform: 'uppercase',
                letterSpacing: '0.16em',
                color: 'var(--hextech-cyan)',
                fontWeight: 700
              }}
            >
              Активна вилазка
            </div>
            <h1 className="hex-title" style={{ fontSize: '1.2rem' }}>
              Summoner&apos;s Rift
            </h1>
          </div>

          {/* Індикатор життів */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              background: 'rgba(1, 10, 19, 0.85)',
              border: '1px solid var(--crimson-accent)'
            }}
            title="Залишок життів у рейді"
          >
            <span style={{ fontSize: '0.78rem', color: 'var(--gold-muted)', marginRight: '4px' }}>
              Життя:
            </span>
            {Array.from({ length: MAX_LIVES }, (_, idx) => (
              <span
                key={idx}
                style={{
                  fontSize: '1.05rem',
                  color: idx < lives ? '#ff3b56' : '#3a1c24',
                  textShadow: idx < lives ? '0 0 8px rgba(232, 64, 87, 0.8)' : 'none'
                }}
              >
                ♥
              </span>
            ))}
          </div>

          {/* Таймер рейду */}
          <div
            style={{
              padding: '6px 12px',
              background: 'rgba(1, 10, 19, 0.85)',
              border: '1px solid var(--gold-dark)',
              fontSize: '0.86rem',
              fontWeight: 700,
              color: 'var(--gold-bright)'
            }}
          >
            Час: {formatTime(elapsedSeconds)}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <div className="coin-badge">
            <span className="coin-icon" />
            <span>+{coinsEarned} у рейді (Всього: {user?.coins ?? 0})</span>
          </div>

          <button
            type="button"
            className="hex-btn"
            onClick={() => {
              soundEngine.playDialogClick();
              onExitToHome();
            }}
            style={{ padding: '9px 16px', fontSize: '0.82rem' }}
          >
            До Головної зали
          </button>

          <button
            type="button"
            className="hex-btn hex-btn-cyan"
            onClick={() => {
              const remainingQuests = entities.quests.filter((q) => !q.completed).length;
              const remainingEnemies = entities.enemies.filter((e) => !e.defeated).length;
              const bonusCoins = remainingQuests * 2 + remainingEnemies * 4;
              onEarnCoins(bonusCoins);
              onFinishRaid({
                isVictory: true,
                completedQuests: entities.quests.length,
                defeatedEnemies: entities.enemies.length,
                totalQuests: entities.quests.length,
                totalEnemies: entities.enemies.length,
                coinsEarned: coinsEarned + bonusCoins,
                timeSeconds: elapsedSeconds
              });
            }}
            style={{ padding: '9px 16px', fontSize: '0.82rem' }}
          >
            [Тест] Перемога
          </button>
        </div>
      </header>

      {/* Повідомлення про поточну подію */}
      <div
        style={{
          maxWidth: '1160px',
          width: '100%',
          margin: '0 auto',
          padding: '10px 18px',
          background: 'rgba(9, 24, 46, 0.88)',
          border: '1px solid rgba(10, 200, 185, 0.4)',
          color: '#b8fff9',
          fontSize: '0.88rem',
          textAlign: 'center',
          fontWeight: 500
        }}
      >
        {statusBanner}
      </div>

      {/* Основна робоча зона: Canvas мапи ліворуч + Журнал цілей праворуч */}
      <div
        style={{
          maxWidth: '1160px',
          width: '100%',
          margin: '0 auto',
          display: 'grid',
          gridTemplateColumns: 'minmax(320px, 684px) 1fr',
          gap: '20px',
          alignItems: 'start'
        }}
      >
        {/* Контейнер HTML5 Canvas мінімапи Summoner's Rift */}
        <div
          className="hex-panel"
          style={{
            padding: '2px',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            background: '#02070c'
          }}
        >
          <canvas
            ref={canvasRef}
            width={CANVAS_SIZE}
            height={CANVAS_SIZE}
            style={{
              width: '100%',
              maxWidth: `${CANVAS_SIZE}px`,
              height: 'auto',
              display: 'block'
            }}
          />
        </div>

        {/* Бічна панель прогресу та легенди */}
        <aside style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Керування та легенда */}
          <div className="hex-panel" style={{ padding: '18px 20px' }}>
            <h2
              className="hex-title"
              style={{ fontSize: '1rem', color: 'var(--gold-primary)', marginBottom: '12px' }}
            >
              Навігація та легенда мапи
            </h2>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                marginBottom: '14px',
                fontSize: '0.84rem',
                color: 'var(--gold-bright)'
              }}
            >
              <span>Рух персонажа:</span>
              {['W', 'A', 'S', 'D'].map((key) => (
                <kbd
                  key={key}
                  style={{
                    padding: '3px 8px',
                    background: '#091428',
                    border: '1px solid var(--gold-primary)',
                    color: 'var(--hextech-cyan)',
                    fontWeight: 700,
                    fontSize: '0.8rem'
                  }}
                >
                  {key}
                </kbd>
              ))}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '9px', fontSize: '0.82rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span
                  style={{
                    width: '14px',
                    height: '14px',
                    borderRadius: '50%',
                    background: '#ffffff',
                    boxShadow: '0 0 8px #ffffff',
                    display: 'inline-block',
                    flexShrink: 0
                  }}
                />
                <span>Ви ({user?.characterName}) — рухайтесь лініями, лісом і річкою</span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span
                  style={{
                    width: '14px',
                    height: '14px',
                    borderRadius: '50%',
                    background: '#0ac8b9',
                    border: '1px solid #ffffff',
                    display: 'inline-block',
                    flexShrink: 0
                  }}
                />
                <span>Синій квест (Сапер 8×8, 10 мін) — нагорода +2 монети</span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span
                  style={{
                    width: '14px',
                    height: '14px',
                    borderRadius: '50%',
                    background: '#e84057',
                    border: '1px solid #ffd6dc',
                    display: 'inline-block',
                    flexShrink: 0
                  }}
                />
                <span>Червоний ворог (Сапер 10×10, 16 мін) — нагорода +4 монети</span>
              </div>
            </div>
          </div>

          {/* Список 5 синіх квестів */}
          <div className="hex-panel" style={{ padding: '18px 20px' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '10px'
              }}
            >
              <h3 className="hex-title" style={{ fontSize: '0.96rem', color: 'var(--hextech-cyan)' }}>
                Сині квести (Аномалії)
              </h3>
              <span style={{ fontWeight: 700, fontSize: '0.85rem', color: '#7ef9f0' }}>
                {completedQuestsCount} / {entities.quests.length}
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
              {entities.quests.map((q) => (
                <div
                  key={q.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '7px 10px',
                    background: q.completed
                      ? 'rgba(10, 50, 77, 0.55)'
                      : 'rgba(3, 12, 24, 0.75)',
                    border: `1px solid ${
                      q.completed ? 'rgba(10, 200, 185, 0.5)' : 'rgba(120, 90, 40, 0.3)'
                    }`,
                    fontSize: '0.8rem',
                    opacity: q.completed ? 0.72 : 1
                  }}
                >
                  <span style={{ textDecoration: q.completed ? 'line-through' : 'none' }}>
                    {q.zone}
                  </span>
                  <span style={{ color: q.completed ? '#5ef2e6' : 'var(--gold-muted)', fontWeight: 700 }}>
                    {q.completed ? '✓' : '+2'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Список 5 червоних ворожих чемпіонів */}
          <div className="hex-panel" style={{ padding: '18px 20px' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '10px'
              }}
            >
              <h3 className="hex-title" style={{ fontSize: '0.96rem', color: 'var(--crimson-accent)' }}>
                Ворожі чемпіони
              </h3>
              <span style={{ fontWeight: 700, fontSize: '0.85rem', color: '#ff7a8c' }}>
                {defeatedEnemiesCount} / {entities.enemies.length}
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {entities.enemies.map((enemy) => (
                <div
                  key={enemy.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                    padding: '7px 10px',
                    background: enemy.defeated
                      ? 'rgba(20, 35, 32, 0.55)'
                      : 'rgba(56, 14, 22, 0.65)',
                    border: `1px solid ${
                      enemy.defeated ? 'rgba(10, 200, 185, 0.4)' : 'rgba(232, 64, 87, 0.45)'
                    }`,
                    opacity: enemy.defeated ? 0.68 : 1
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '9px', minWidth: 0 }}>
                    <img
                      src={getChampionSquareUrl(enemy.championId, ddragonVersion)}
                      alt={enemy.championName}
                      style={{
                        width: '28px',
                        height: '28px',
                        borderRadius: '50%',
                        border: '1px solid var(--crimson-accent)',
                        flexShrink: 0
                      }}
                    />
                    <div style={{ minWidth: 0 }}>
                      <div
                        style={{
                          fontWeight: 700,
                          fontSize: '0.82rem',
                          textDecoration: enemy.defeated ? 'line-through' : 'none',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        }}
                      >
                        {enemy.championName}
                      </div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--gold-muted)' }}>{enemy.zone}</div>
                    </div>
                  </div>

                  <span
                    style={{
                      fontWeight: 700,
                      fontSize: '0.8rem',
                      color: enemy.defeated ? '#5ef2e6' : '#ffd875',
                      flexShrink: 0
                    }}
                  >
                    {enemy.defeated ? 'Здолано' : '+4'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>

      {/* Модальне вікно класичного Сапера при взаємодії з синім квестом або червоним ворогом */}
      {activeChallenge && (
        <MinesweeperModal
          challenge={activeChallenge}
          ddragonVersion={ddragonVersion}
          onWin={handleChallengeWin}
          onLose={handleChallengeLose}
          onClose={handleChallengeCancel}
        />
      )}
    </div>
  );
}