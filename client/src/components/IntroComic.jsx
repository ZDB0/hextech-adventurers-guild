import React, { useEffect, useRef, useState } from 'react';
import {
  COMIC_CHAMPIONS,
  getChampionSplashUrl,
  getChampionSquareUrl
} from '../utils/ddragon';
import { soundEngine } from '../utils/soundEngine';



const QTE_WORDS = ['HIT!', 'STRIKE!', 'ATTACK!'];
const STORAGE_ACCOUNTS_KEY = 'hextech_guild_accounts';

function randomPromptPosition() {
  return {
    top: `${22 + Math.floor(Math.random() * 54)}%`,
    left: `${18 + Math.floor(Math.random() * 64)}%`,
    word: QTE_WORDS[Math.floor(Math.random() * QTE_WORDS.length)]
  };
}

export default function IntroComic({ existingAccounts = [], onCompleteRegistration }) {
  // Етапи вступу:
  // 1 — Чорний екран (QTE-клікер 20..30 кліків)
  // 2 — Анімація пащі Таам Кенча, який випльовує гравця
  // 3 — Сцена 1: Ліс (4 чемпіони, знайомство, введення імені гравця)
  // 4 — Сцена 2: Місто на фоні таверни (Логін/Пароль, запрошення до Спілки авантюристів)
  const [stage, setStage] = useState(1);

  // --- Стан Етапу 1 (QTE-клікер) ---
  const [targetClicks] = useState(() => Math.floor(Math.random() * 11) + 20); // 20..30
  const [clicks, setClicks] = useState(0);
  const [qtePrompt, setQtePrompt] = useState(() => randomPromptPosition());
  const [shakeKey, setShakeKey] = useState(0);
  const [slashEffects, setSlashEffects] = useState([]);

  // --- Стан Етапу 2 (Таам Кенч) ---
  const tahmCanvasRef = useRef(null);
  const [spitFlash, setSpitFlash] = useState(false);

  // --- Стан Етапу 3 (Сцена 1: Ліс) ---
  // Крок діалогу:
  // 0..3: герої переговорюються і питають "Хто ти?"
  // 4: форма вводу імені гравця
  // 5..7: герої вирішують відвести новачка до міста
  const [forestStep, setForestStep] = useState(0);
  const [playerName, setPlayerName] = useState('');
  const [nameError, setNameError] = useState('');

  // --- Стан Етапу 4 (Сцена 2: Місто / Таверна) ---
  // Під-фази:
  // 'form' — введення Логіну та Пароля
  // 'guildDialog' — розповідь про Спілку авантюристів
  // 'accepted' — фінальна репліка "Тоді відправимось на перше завдання"
  const [cityPhase, setCityPhase] = useState('form');
  const [regLogin, setRegLogin] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regError, setRegError] = useState('');
  const [cityDialogIndex, setCityDialogIndex] = useState(0);

  // =========================================================================
  // ЕТАП 1: Запуск приглушених криків на чорному екрані
  // =========================================================================
  useEffect(() => {
    if (stage === 1) {
      // Приглушені крики/стогін генеруються через Web Audio API.
      // За бажанням ви можете покласти власний файл у client/public/assets/screams.mp3
      // та розкоментувати його відтворення у client/src/utils/soundEngine.js
      soundEngine.startScreamsLoop();
    } else {
      soundEngine.stopScreamsLoop();
    }

    return () => {
      soundEngine.stopScreamsLoop();
    };
  }, [stage]);

  const handleBlackScreenClick = (e) => {
    if (stage !== 1) return;

    const nextClicks = clicks + 1;
    setClicks(nextClicks);
    setShakeKey((prev) => prev + 1);
    soundEngine.playHitSlash();

    // Ефект удару в точці кліку
    const burstId = `${Date.now()}-${Math.random()}`;
    const newEffect = {
      id: burstId,
      x: e.clientX,
      y: e.clientY,
      angle: Math.floor(Math.random() * 360)
    };
    setSlashEffects((prev) => [...prev.slice(-6), newEffect]);
    setTimeout(() => {
      setSlashEffects((prev) => prev.filter((item) => item.id !== burstId));
    }, 360);

    if (nextClicks >= targetClicks) {
      soundEngine.stopScreamsLoop();
      soundEngine.playTahmSpit();
      setStage(2);
    } else {
      setQtePrompt(randomPromptPosition());
    }
  };

  // =========================================================================
  // ЕТАП 2: Canvas/CSS-анімація Таам Кенча, який випльовує гравця
  // =========================================================================
  useEffect(() => {
    if (stage !== 2) return;

    const canvas = tahmCanvasRef.current;
    let animId;
    const startTime = performance.now();
    const totalDuration = 3100;

    const drawTahmMaw = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / totalDuration);

      if (canvas) {
        const ctx = canvas.getContext('2d');
        const w = (canvas.width = window.innerWidth);
        const h = (canvas.height = window.innerHeight);
        const cx = w / 2;
        const cy = h / 2;

        ctx.clearRect(0, 0, w, h);

        // Темно-болотна безодня пащі
        const bgGrad = ctx.createRadialGradient(cx, cy, 30, cx, cy, Math.max(w, h) * 0.7);
        bgGrad.addColorStop(0, progress > 0.55 ? '#5ef2d6' : '#2a0812');
        bgGrad.addColorStop(0.45, '#172924');
        bgGrad.addColorStop(1, '#020608');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, w, h);

        // Розкриття пащі Таам Кенча
        const jawOpen = Math.sin(Math.min(1, progress * 1.35) * (Math.PI * 0.65)) * (h * 0.42);
        const mawWidth = Math.min(w * 0.82, 760);

        // Моторошні золотисто-зелені очі річкового демона зверху
        const eyeY = Math.max(70, cy - jawOpen - 75);
        [-155, 155].forEach((offsetX) => {
          ctx.save();
          ctx.beginPath();
          ctx.ellipse(cx + offsetX, eyeY, 44, 22, offsetX < 0 ? 0.18 : -0.18, 0, Math.PI * 2);
          ctx.fillStyle = '#d4af37';
          ctx.shadowColor = '#0ac8b9';
          ctx.shadowBlur = 24;
          ctx.fill();

          // Вертикальна зіниця
          ctx.beginPath();
          ctx.ellipse(cx + offsetX, eyeY, 7, 17, 0, 0, Math.PI * 2);
          ctx.fillStyle = '#090d0c';
          ctx.fill();
          ctx.restore();
        });

        // Глибина пащі
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(cx, cy, mawWidth * 0.48, Math.max(24, jawOpen), 0, 0, Math.PI * 2);
        ctx.fillStyle = '#3b0916';
        ctx.fill();
        ctx.lineWidth = 10;
        ctx.strokeStyle = '#1b473e';
        ctx.stroke();

        // Величезний язик, що виштовхує гравця назовні
        const tongueReach = progress > 0.35 ? (progress - 0.35) * 1.55 : 0;
        ctx.beginPath();
        ctx.ellipse(
          cx,
          cy + jawOpen * 0.25,
          mawWidth * (0.24 + tongueReach * 0.28),
          Math.max(18, jawOpen * (0.45 + tongueReach * 0.4)),
          0,
          0,
          Math.PI * 2
        );
        ctx.fillStyle = '#a82846';
        ctx.fill();

        // Ряди гострих зубів зверху та знизу
        const toothCount = 11;
        ctx.fillStyle = '#e8dec3';
        for (let i = 0; i < toothCount; i++) {
          const t = (i / (toothCount - 1)) * 2 - 1;
          const tx = cx + t * (mawWidth * 0.4);
          const archY = Math.sqrt(Math.max(0, 1 - t * t)) * jawOpen;

          // Верхній зуб
          ctx.beginPath();
          ctx.moveTo(tx - 14, cy - archY);
          ctx.lineTo(tx + 14, cy - archY);
          ctx.lineTo(tx, cy - archY + 34);
          ctx.closePath();
          ctx.fill();

          // Нижній зуб
          ctx.beginPath();
          ctx.moveTo(tx - 14, cy + archY);
          ctx.lineTo(tx + 14, cy + archY);
          ctx.lineTo(tx, cy + archY - 34);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();

        // Вуса сома (фірмова риса Таам Кенча)
        ctx.save();
        ctx.strokeStyle = '#2d6e60';
        ctx.lineWidth = 9;
        ctx.lineCap = 'round';
        [-1, 1].forEach((dir) => {
          ctx.beginPath();
          ctx.moveTo(cx + dir * (mawWidth * 0.44), cy + 10);
          ctx.quadraticCurveTo(
            cx + dir * (mawWidth * 0.62),
            cy + 95,
            cx + dir * (mawWidth * 0.54),
            cy + 185
          );
          ctx.stroke();
        });
        ctx.restore();
      }

      if (progress >= 0.68 && !spitFlash) {
        setSpitFlash(true);
      }

      if (progress < 1) {
        animId = requestAnimationFrame(drawTahmMaw);
      } else {
        setStage(3);
      }
    };

    animId = requestAnimationFrame(drawTahmMaw);
    return () => cancelAnimationFrame(animId);
  }, [stage, spitFlash]);

  // =========================================================================
  // ЕТАП 3: Сцена 1 — Ліс (діалоги 4 чемпіонів та введення імені)
  // =========================================================================
  const forestDialogues = [
    {
      speakerId: 'Nocturne',
      speakerName: 'Ноктюрн',
      text: '«Хто це? Ми ніколи його не бачили раніше?.. Темрява викинула його просто до наших ніг.»'
    },
    {
      speakerId: 'Caitlyn',
      speakerName: 'Кейтлін',
      text: '«Судячи зі слідів на землі, його щойно виплюнув сам Таам Кенч. Диво, що він уцілів.»'
    },
    {
      speakerId: 'Aurora',
      speakerName: 'Аврора',
      text: '«Дивіться, він розплющує очі! Його дух ще тремтить між світами, але він при тямі.»'
    },
    {
      speakerId: 'Nunu',
      speakerName: 'Нуну',
      text: '«Гей, мандрівнику! Ти в порядку? Хто ти?»'
    },
    // index 4 -> форма вводу імені
    null,
    {
      speakerId: 'Caitlyn',
      speakerName: 'Кейтлін',
      text: `«Приємно познайомитися, ${playerName}. Залишати новачка самого в цьому небезпечному лісі ми точно не можемо.»`
    },
    {
      speakerId: 'Nunu',
      speakerName: 'Нуну',
      text: '«Віллумп теж так думає! Ходімо з нами до міста — там безпечно, і ми все тобі пояснимо!»'
    },
    {
      speakerId: 'Nocturne',
      speakerName: 'Ноктюрн',
      text: '«Рушаймо до міських воріт, доки нічні тіні знову не згустилися над стежкою.»'
    }
  ];

  const handleForestClick = () => {
    if (stage !== 3) return;
    // На кроці 4 очікуємо введення імені з клавіатури
    if (forestStep === 4) return;

    soundEngine.playDialogClick();
    if (forestStep < forestDialogues.length - 1) {
      setForestStep((prev) => prev + 1);
    } else {
      setStage(4);
    }
  };

  const handleConfirmName = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const trimmed = playerName.trim();
    if (!trimmed) {
      setNameError('Впишіть ваше ім’я, щоб герої знали, як до вас звертатися.');
      return;
    }
    if (trimmed.length < 2) {
      setNameError('Ім’я має містити щонайменше 2 символи.');
      return;
    }
    setNameError('');
    soundEngine.playDialogClick();
    setForestStep(5);
  };

  // =========================================================================
  // ЕТАП 4: Сцена 2 — Місто на фоні таверни (Логін/Пароль та Спілка)
  // =========================================================================
  const cityDialogues = [
    {
      speakerId: 'Aurora',
      speakerName: 'Аврора',
      text: `«Тепер, коли твої дані записані в міському реєстрі, дозволь розповісти, хто ми такі, ${playerName}.»`
    },
    {
      speakerId: 'Caitlyn',
      speakerName: 'Кейтлін',
      text: '«Ми — учасники Спілки авантюристів. Наша гільдія очищує Ущелину та прилеглі землі від монстрів, розломів і ворожих чемпіонів.»'
    },
    {
      speakerId: 'Nocturne',
      speakerName: 'Ноктюрн',
      text: '«Ми бачили крізь морок, як люто і вправно ти відбивався в лісі до того, як тебе проковтнув Таам Кенч. Такий боєць потрібен нам.»'
    },
    {
      speakerId: 'Nunu',
      speakerName: 'Нуну',
      text: '«Приєднуйся до Спілки авантюристів! Разом ми виконаємо будь-яке завдання і здобудемо славу!»'
    }
  ];

  const handleCredentialsSubmit = (e) => {
    e.preventDefault();
    const cleanLogin = regLogin.trim();
    if (!cleanLogin || !regPassword) {
      setRegError('Заповніть поля Логін та Пароль для завершення реєстрації.');
      return;
    }

    let stored = existingAccounts;
    if (!Array.isArray(stored) || stored.length === 0) {
      try {
        stored = JSON.parse(localStorage.getItem(STORAGE_ACCOUNTS_KEY) || '[]');
      } catch {
        stored = [];
      }
    }

    const exists = stored.some((acc) => acc.login.toLowerCase() === cleanLogin.toLowerCase());
    if (exists) {
      setRegError('Цей логін уже зайнятий іншим авантюристом. Оберіть інший.');
      return;
    }

    setRegError('');
    soundEngine.playDialogClick();
    setCityPhase('guildDialog');
    setCityDialogIndex(0);
  };

  const handleCityDialogAdvance = () => {
    if (cityPhase !== 'guildDialog') return;
    if (cityDialogIndex < cityDialogues.length - 1) {
      soundEngine.playDialogClick();
      setCityDialogIndex((prev) => prev + 1);
    }
  };

  const handleAcceptGuild = () => {
    soundEngine.playChallengeWin();
    setCityPhase('accepted');
  };

  const handleFinishIntro = () => {
    const newAccount = {
      login: regLogin.trim(),
      password: regPassword,
      characterName: playerName.trim(),
      coins: 0,
      ownedSkins: [],
      selectedSkin: null,
      isNewUser: true,
      riotAccount: null
    };
    onCompleteRegistration(newAccount);
  };

  // =========================================================================
  // РЕНДЕР ЕТАПУ 1: ЧОРНИЙ ЕКРАН (QTE-КЛІКЕР)
  // =========================================================================
  if (stage === 1) {
    return (
      <div
        key={shakeKey}
        onClick={handleBlackScreenClick}
        className={clicks > 0 ? 'animate-shake' : ''}
        style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: '#000000',
          cursor: 'crosshair',
          overflow: 'hidden',
          zIndex: 100
        }}
      >
        {/* Ледь помітний багряний відблиск при ударах */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'radial-gradient(circle at center, transparent 35%, rgba(160, 15, 35, 0.22) 100%)',
            pointerEvents: 'none'
          }}
        />

        {/* Верхній лічильник супротиву */}
        <div
          style={{
            position: 'absolute',
            top: '28px',
            left: '50%',
            transform: 'translateX(-50%)',
            textAlign: 'center',
            pointerEvents: 'none'
          }}
        >
          <p
            style={{
              color: '#a83244',
              fontSize: '0.85rem',
              letterSpacing: '0.18em',
              textTransform: 'uppercase',
              fontWeight: 700
            }}
          >
            Темрява поглинає тебе — клікай ЛКМ, щоб відбиватися!
          </p>
          <div
            style={{
              marginTop: '8px',
              width: '240px',
              height: '6px',
              background: '#1a060a',
              border: '1px solid #5c1622',
              marginInline: 'auto'
            }}
          >
            <div
              style={{
                width: `${Math.min(100, (clicks / targetClicks) * 100)}%`,
                height: '100%',
                background: 'linear-gradient(90deg, #9e1b30, #ff465e)',
                transition: 'width 0.1s ease-out'
              }}
            />
          </div>
        </div>

        {/* Пульсуючий червоний напис англійською у випадкових координатах */}
        <div
          className="qte-strike-text"
          style={{
            position: 'absolute',
            top: qtePrompt.top,
            left: qtePrompt.left,
            fontFamily: 'var(--font-display)',
            fontSize: 'clamp(2.4rem, 5vw, 4.2rem)',
            fontWeight: 900,
            color: '#ff2a44',
            letterSpacing: '0.08em',
            pointerEvents: 'none'
          }}
        >
          {qtePrompt.word}
        </div>

        {/* Візуальні розрізи від кліків миші */}
        {slashEffects.map((slash) => (
          <div
            key={slash.id}
            style={{
              position: 'fixed',
              left: slash.x,
              top: slash.y,
              width: '120px',
              height: '4px',
              background: 'linear-gradient(90deg, transparent, #ff4d67, #ffffff, #ff4d67, transparent)',
              boxShadow: '0 0 18px #ff2a44',
              transform: `translate(-50%, -50%) rotate(${slash.angle}deg)`,
              pointerEvents: 'none'
            }}
          />
        ))}
      </div>
    );
  }

  // =========================================================================
  // РЕНДЕР ЕТАПУ 2: АНІМАЦІЯ ТААМ КЕНЧА
  // =========================================================================
  if (stage === 2) {
    return (
      <div
        style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: '#020608',
          overflow: 'hidden',
          zIndex: 110
        }}
      >
        {/*
          Якщо у вас є власна GIF-анімація Таам Кенча, покладіть її у:
          client/public/assets/tahm-kench.gif
          та розкоментуйте блок <img> нижче:
          <img
            src="/assets/tahm-kench.gif"
            alt="Tahm Kench"
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        */}
        <canvas
          ref={tahmCanvasRef}
          style={{
            display: 'block',
            width: '100%',
            height: '100%'
          }}
        />

        {/* Сліпучий спалах при випльовуванні з пащі */}
        {spitFlash && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              background:
                'radial-gradient(circle at center, #ffffff 0%, #c9fff9 55%, rgba(10, 200, 185, 0.9) 100%)',
              animation: 'fadeIn 0.85s forwards ease-in',
              pointerEvents: 'none'
            }}
          />
        )}
      </div>
    );
  }

  // =========================================================================
  // РЕНДЕР ЕТАПУ 3: СЦЕНА 1 — ЛІС (ВИД ВІД 1-Ї ОСОБИ, 4 ЧЕМПІОНИ)
  // =========================================================================
  if (stage === 3) {
    const activeDialogue = forestDialogues[forestStep];
    const activeSpeakerId = activeDialogue?.speakerId || 'Nunu';

    return (
      <div
        onClick={handleForestClick}
        style={{
          minHeight: '100vh',
          width: '100%',
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '24px',
          cursor: forestStep === 4 ? 'default' : 'pointer',
          overflow: 'hidden',
          background:
            'radial-gradient(circle at 50% 25%, #16332c 0%, #091819 52%, #03090c 100%)'
        }}
      >
        {/* Атмосферне місячне сяйво та силуети дерев лісу Рунтерри */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage:
              'repeating-linear-gradient(90deg, rgba(4, 12, 14, 0.75) 0px, rgba(4, 12, 14, 0.75) 28px, transparent 28px, transparent 145px)',
            opacity: 0.45,
            pointerEvents: 'none'
          }}
        />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            boxShadow: 'inset 0 0 130px rgba(0, 0, 0, 0.92)',
            pointerEvents: 'none'
          }}
        />

        {/* Верхній бейдж локації */}
        <div style={{ position: 'relative', zIndex: 5, textAlign: 'center' }}>
          <span
            style={{
              display: 'inline-block',
              padding: '6px 18px',
              background: 'rgba(1, 10, 19, 0.82)',
              border: '1px solid var(--gold-dark)',
              color: 'var(--gold-primary)',
              fontFamily: 'var(--font-display)',
              fontSize: '0.82rem',
              letterSpacing: '0.16em',
              textTransform: 'uppercase'
            }}
          >
            Сцена I — Сутінковий Ліс Рунтерри (Вид від 1-ї особи)
          </span>
        </div>

        {/* 4 Чемпіони, що стоять навколо гравця */}
        <div
          style={{
            position: 'relative',
            zIndex: 5,
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
            gap: '18px',
            maxWidth: '1040px',
            width: '100%',
            margin: 'auto'
          }}
        >
          {COMIC_CHAMPIONS.map((champ) => {
            const isSpeaking = activeSpeakerId === champ.id;
            return (
              <div
                key={champ.id}
                style={{
                  background: isSpeaking
                    ? 'linear-gradient(180deg, rgba(16, 42, 66, 0.95) 0%, rgba(5, 14, 26, 0.98) 100%)'
                    : 'rgba(5, 14, 24, 0.78)',
                  border: isSpeaking
                    ? '2px solid var(--hextech-cyan)'
                    : '1px solid rgba(120, 90, 40, 0.45)',
                  boxShadow: isSpeaking
                    ? '0 0 28px rgba(10, 200, 185, 0.45)'
                    : '0 8px 24px rgba(0, 0, 0, 0.65)',
                  transform: isSpeaking ? 'translateY(-8px) scale(1.03)' : 'scale(0.98)',
                  transition: 'all 0.25s ease',
                  overflow: 'hidden'
                }}
              >
                <div style={{ position: 'relative', height: '190px', overflow: 'hidden' }}>
                  <img
                    src={getChampionSplashUrl(champ.id, 0)}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = getChampionSquareUrl(champ.id);
                    }}
                    alt={champ.uaName}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      objectPosition: 'center top',
                      filter: isSpeaking ? 'brightness(1.1)' : 'brightness(0.68)'
                    }}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background:
                        'linear-gradient(180deg, transparent 45%, rgba(5, 14, 26, 0.98) 100%)'
                    }}
                  />
                </div>
                <div style={{ padding: '10px 14px 14px', textAlign: 'center' }}>
                  <div
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontWeight: 700,
                      fontSize: '1.05rem',
                      color: isSpeaking ? '#7ef9f0' : 'var(--gold-bright)'
                    }}
                  >
                    {champ.uaName}
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--gold-muted)', marginTop: '2px' }}>
                    {champ.role}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Нижня діалогова панель або поле вводу імені гравця */}
        <div
          style={{
            position: 'relative',
            zIndex: 10,
            maxWidth: '860px',
            width: '100%',
            margin: '0 auto'
          }}
        >
          {forestStep === 4 ? (
            <form
              onSubmit={handleConfirmName}
              onClick={(e) => e.stopPropagation()}
              className="hex-panel"
              style={{ padding: '24px 28px' }}
            >
              <div
                style={{
                  fontFamily: 'var(--font-display)',
                  color: 'var(--hextech-cyan)',
                  fontSize: '1rem',
                  fontWeight: 700,
                  marginBottom: '8px'
                }}
              >
                Нуну запитує: «Хто ти, мандрівнику?»
              </div>
              <p style={{ fontSize: '0.88rem', color: 'var(--gold-muted)', marginBottom: '14px' }}>
                Впишіть ім’я вашого персонажа з клавіатури — воно відображатиметься у вашому профілі:
              </p>
              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                <input
                  type="text"
                  className="hex-input"
                  placeholder="Введіть ім'я героя..."
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  autoFocus
                  maxLength={24}
                  style={{ flex: '1 1 260px' }}
                />
                <button type="submit" className="hex-btn hex-btn-cyan">
                  Підтвердити ім’я
                </button>
              </div>
              {nameError && (
                <p style={{ color: '#ff7a8c', fontSize: '0.83rem', marginTop: '8px' }}>{nameError}</p>
              )}
            </form>
          ) : (
            <div className="hex-panel" style={{ padding: '22px 28px' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '8px'
                }}
              >
                <span
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontWeight: 700,
                    fontSize: '1.08rem',
                    color: 'var(--hextech-cyan)'
                  }}
                >
                  {activeDialogue?.speakerName}
                </span>
                <span style={{ fontSize: '0.78rem', color: 'var(--gold-muted)' }}>
                  Натисніть ЛКМ, щоб продовжити ▸
                </span>
              </div>
              <p style={{ fontSize: '1.02rem', lineHeight: 1.55, color: 'var(--gold-bright)' }}>
                {activeDialogue?.text}
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // РЕНДЕР ЕТАПУ 4: СЦЕНА 2 — МІСТО НА ФОНІ ТАВЕРНИ РУНТЕРРИ
  // =========================================================================
  const currentCityLine = cityDialogues[cityDialogIndex];

  return (
    <div
      onClick={handleCityDialogAdvance}
      style={{
        minHeight: '100vh',
        width: '100%',
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '24px',
        cursor: cityPhase === 'guildDialog' ? 'pointer' : 'default',
        overflow: 'hidden',
        background:
          'radial-gradient(circle at 50% 30%, #3b2414 0%, #17121c 52%, #050811 100%)'
      }}
    >
      {/* Стилізована архітектура таверни Рунтерри та ліхтарі на фоні */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'radial-gradient(circle at 22% 38%, rgba(255, 183, 77, 0.22) 0%, transparent 24%), radial-gradient(circle at 78% 38%, rgba(255, 183, 77, 0.22) 0%, transparent 24%), radial-gradient(circle at 50% 18%, rgba(10, 200, 185, 0.16) 0%, transparent 32%)',
          pointerEvents: 'none'
        }}
      />

      {/* Заголовок локації */}
      <div style={{ position: 'relative', zIndex: 5, textAlign: 'center' }}>
        <span
          style={{
            display: 'inline-block',
            padding: '6px 18px',
            background: 'rgba(1, 10, 19, 0.85)',
            border: '1px solid var(--gold-primary)',
            color: 'var(--gold-bright)',
            fontFamily: 'var(--font-display)',
            fontSize: '0.82rem',
            letterSpacing: '0.16em',
            textTransform: 'uppercase'
          }}
        >
          Сцена II — Таверна «Хекстек і Меч», Місто Пілтовер
        </span>
      </div>

      {/* Міні-портрети 4 супутників біля таверни */}
      <div
        style={{
          position: 'relative',
          zIndex: 5,
          display: 'flex',
          justifyContent: 'center',
          gap: '16px',
          flexWrap: 'wrap',
          marginTop: '14px'
        }}
      >
        {COMIC_CHAMPIONS.map((champ) => {
          const isSpeaking =
            cityPhase === 'guildDialog' && currentCityLine?.speakerId === champ.id;
          return (
            <div
              key={champ.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '8px 14px',
                background: isSpeaking ? 'rgba(10, 46, 68, 0.94)' : 'rgba(9, 20, 40, 0.82)',
                border: isSpeaking
                  ? '2px solid var(--hextech-cyan)'
                  : '1px solid rgba(200, 170, 110, 0.35)',
                boxShadow: isSpeaking ? '0 0 20px rgba(10, 200, 185, 0.45)' : 'none',
                transition: 'all 0.2s ease'
              }}
            >
              <img
                src={getChampionSquareUrl(champ.id)}
                alt={champ.uaName}
                style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '50%',
                  border: '1px solid var(--gold-primary)'
                }}
              />
              <div>
                <div
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontWeight: 700,
                    fontSize: '0.9rem',
                    color: isSpeaking ? '#7ef9f0' : 'var(--gold-bright)'
                  }}
                >
                  {champ.uaName}
                </div>
                <div style={{ fontSize: '0.72rem', color: 'var(--gold-muted)' }}>{champ.role}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Центральний блок: Форма реєстрації або Діалог вступу до Спілки */}
      <div
        style={{
          position: 'relative',
          zIndex: 10,
          maxWidth: '640px',
          width: '100%',
          margin: 'auto'
        }}
      >
        {cityPhase === 'form' && (
          <form
            onSubmit={handleCredentialsSubmit}
            onClick={(e) => e.stopPropagation()}
            className="hex-panel"
            style={{ padding: '28px 32px' }}
          >
            <h2 className="hex-title" style={{ fontSize: '1.35rem', marginBottom: '6px' }}>
              Реєстрація в таверні міста
            </h2>
            <p style={{ fontSize: '0.88rem', color: 'var(--gold-muted)', marginBottom: '18px' }}>
              Ім’я героя <strong style={{ color: 'var(--hextech-cyan)' }}>{playerName}</strong> уже
              записане. Створіть Логін та Пароль для свого облікового запису:
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label
                  htmlFor="reg-login"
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
                  Логін
                </label>
                <input
                  id="reg-login"
                  type="text"
                  className="hex-input"
                  placeholder="Придумайте логін"
                  value={regLogin}
                  onChange={(e) => setRegLogin(e.target.value)}
                  autoFocus
                />
              </div>

              <div>
                <label
                  htmlFor="reg-password"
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
                  Пароль
                </label>
                <input
                  id="reg-password"
                  type="password"
                  className="hex-input"
                  placeholder="Придумайте пароль"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                />
              </div>

              {regError && (
                <div
                  style={{
                    padding: '10px 12px',
                    background: 'rgba(92, 22, 34, 0.78)',
                    border: '1px solid var(--crimson-accent)',
                    color: '#ffd6dc',
                    fontSize: '0.84rem'
                  }}
                >
                  {regError}
                </div>
              )}

              <button
                type="submit"
                className="hex-btn hex-btn-cyan"
                style={{ marginTop: '6px', width: '100%' }}
              >
                Завершити реєстрацію
              </button>
            </div>
          </form>
        )}

        {cityPhase === 'guildDialog' && (
          <div className="hex-panel" style={{ padding: '26px 30px' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '10px'
              }}
            >
              <span
                style={{
                  fontFamily: 'var(--font-display)',
                  fontWeight: 700,
                  fontSize: '1.1rem',
                  color: 'var(--hextech-cyan)'
                }}
              >
                {currentCityLine?.speakerName}
              </span>
              <span style={{ fontSize: '0.78rem', color: 'var(--gold-muted)' }}>
                {cityDialogIndex < cityDialogues.length - 1
                  ? 'Натисніть ЛКМ для продовження ▸'
                  : 'Прийміть рішення'}
              </span>
            </div>

            <p style={{ fontSize: '1.03rem', lineHeight: 1.6, color: 'var(--gold-bright)' }}>
              {currentCityLine?.text}
            </p>

            {cityDialogIndex === cityDialogues.length - 1 && (
              <div
                onClick={(e) => e.stopPropagation()}
                style={{ marginTop: '22px', textAlign: 'center' }}
              >
                <button
                  type="button"
                  className="hex-btn hex-btn-cyan pulse-cyan"
                  onClick={handleAcceptGuild}
                  style={{ padding: '13px 28px', fontSize: '1rem' }}
                >
                  Погодитися та вступити
                </button>
              </div>
            )}
          </div>
        )}

        {cityPhase === 'accepted' && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="hex-panel animate-banner-slam"
            style={{ padding: '32px', textAlign: 'center' }}
          >
            <p
              style={{
                fontSize: '0.8rem',
                letterSpacing: '0.2em',
                textTransform: 'uppercase',
                color: 'var(--hextech-cyan)',
                fontWeight: 700,
                marginBottom: '10px'
              }}
            >
              Нового учасника прийнято до лав гільдії!
            </p>
            <h2
              className="hex-title"
              style={{ fontSize: '1.45rem', lineHeight: 1.4, marginBottom: '22px' }}
            >
              «Тоді відправимось на перше завдання»
            </h2>
            <button
              type="button"
              className="hex-btn hex-btn-cyan pulse-cyan"
              onClick={handleFinishIntro}
              style={{ padding: '13px 32px', fontSize: '1rem' }}
            >
              Вирушити до Головної зали
            </button>
          </div>
        )}
      </div>

      <div style={{ height: '12px' }} />
    </div>
  );
}