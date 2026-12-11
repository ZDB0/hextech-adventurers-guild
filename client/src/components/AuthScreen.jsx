import React, { useState } from 'react';
import { soundEngine } from '../utils/soundEngine';



const STORAGE_ACCOUNTS_KEY = 'hextech_guild_accounts';

export default function AuthScreen({ accounts = [], onLoginSuccess, onStartRegister }) {
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isDissolving, setIsDissolving] = useState(false);
  const [particles, setParticles] = useState([]);

  const getStoredAccounts = () => {
    if (Array.isArray(accounts) && accounts.length > 0) {
      return accounts;
    }
    try {
      const raw = localStorage.getItem(STORAGE_ACCOUNTS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };

  const handleLoginSubmit = (e) => {
    e.preventDefault();
    if (isDissolving) return;

    const cleanLogin = login.trim();
    if (!cleanLogin || !password) {
      setError('Введіть логін та пароль для входу до Спілки.');
      return;
    }

    const allAccounts = getStoredAccounts();
    const matched = allAccounts.find(
      (acc) => acc.login.toLowerCase() === cleanLogin.toLowerCase() && acc.password === password
    );

    if (!matched) {
      setError('Невірний логін або пароль. Перевірте дані або зареєструйте нового авантюриста.');
      return;
    }

    setError('');
    soundEngine.playDialogClick();
    // Успішний вхід: миттєвий перехід на Головну сторінку без навчання
    onLoginSuccess({
      ...matched,
      isNewUser: false
    });
  };

  const handleRegisterClick = () => {
    if (isDissolving) return;
    setError('');
    soundEngine.playMagicBurst();

    // Генеруємо 42 світлові магічні частинки для розсипання стартового вікна
    const generated = Array.from({ length: 42 }, (_, idx) => {
      const angle = (Math.PI * 2 * idx) / 42 + (Math.random() - 0.5) * 0.35;
      const distance = 130 + Math.random() * 260;
      return {
        id: idx,
        dx: `${Math.round(Math.cos(angle) * distance)}px`,
        dy: `${Math.round(Math.sin(angle) * distance)}px`,
        left: `${35 + Math.random() * 30}%`,
        top: `${35 + Math.random() * 30}%`,
        size: 5 + Math.round(Math.random() * 6),
        delay: `${(Math.random() * 0.14).toFixed(2)}s`
      };
    });

    setParticles(generated);
    setIsDissolving(true);

    // Після завершення магічного розсипання та спалаху запускаємо інтерактивний комікс
    setTimeout(() => {
      onStartRegister();
    }, 950);
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        width: '100%',
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
        overflow: 'hidden',
        background:
          'radial-gradient(circle at 50% 35%, #0d253f 0%, #050f1e 55%, #01060d 100%)'
      }}
    >
      {/* Декоративні хекстек-кільця на фоні */}
      <div
        style={{
          position: 'absolute',
          width: '620px',
          height: '620px',
          borderRadius: '50%',
          border: '1px solid rgba(10, 200, 185, 0.14)',
          boxShadow: '0 0 80px rgba(10, 200, 185, 0.08) inset',
          pointerEvents: 'none'
        }}
      />
      <div
        style={{
          position: 'absolute',
          width: '460px',
          height: '460px',
          borderRadius: '50%',
          border: '1px dashed rgba(200, 170, 110, 0.2)',
          pointerEvents: 'none'
        }}
      />

      {/* Спалах при розсипанні вікна */}
      {isDissolving && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background:
              'radial-gradient(circle at center, rgba(255,255,255,0.95) 0%, rgba(10,200,185,0.55) 45%, rgba(1,10,19,0.98) 100%)',
            zIndex: 50,
            animation: 'fadeIn 0.85s forwards ease-in',
            pointerEvents: 'none'
          }}
        />
      )}

      {/* Магічні світлові частинки */}
      {isDissolving &&
        particles.map((p) => (
          <span
            key={p.id}
            className="magic-particle"
            style={{
              left: p.left,
              top: p.top,
              width: `${p.size}px`,
              height: `${p.size}px`,
              '--dx': p.dx,
              '--dy': p.dy,
              animationDelay: p.delay,
              zIndex: 60
            }}
          />
        ))}

      {/* Головна картка входу / реєстрації */}
      <div
        className={`hex-panel ${isDissolving ? 'auth-dissolving' : ''}`}
        style={{
          width: '100%',
          maxWidth: '440px',
          padding: '38px 34px',
          zIndex: 10
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <div
            style={{
              width: '54px',
              height: '54px',
              margin: '0 auto 14px',
              transform: 'rotate(45deg)',
              border: '2px solid var(--hextech-cyan)',
              background:
                'radial-gradient(circle, rgba(10, 200, 185, 0.45) 0%, rgba(9, 20, 40, 0.95) 75%)',
              boxShadow: '0 0 22px rgba(10, 200, 185, 0.55)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <div
              style={{
                width: '18px',
                height: '18px',
                background: '#f0e6d2',
                boxShadow: '0 0 12px #ffffff'
              }}
            />
          </div>

          <p
            style={{
              fontSize: '0.75rem',
              letterSpacing: '0.22em',
              textTransform: 'uppercase',
              color: 'var(--hextech-cyan)',
              fontWeight: 700,
              marginBottom: '6px'
            }}
          >
            Хроніки Рунтерри
          </p>
          <h1 className="hex-title" style={{ fontSize: '1.75rem', lineHeight: 1.2 }}>
            Спілка Авантюристів
          </h1>
          <p
            style={{
              marginTop: '8px',
              fontSize: '0.88rem',
              color: 'var(--gold-muted)'
            }}
          >
            Увійдіть до свого профілю або розпочніть новий шлях у темних землях
          </p>
        </div>

        <form onSubmit={handleLoginSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <label
              htmlFor="auth-login"
              style={{
                display: 'block',
                fontSize: '0.8rem',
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
              id="auth-login"
              type="text"
              className="hex-input"
              placeholder="Введіть ваш логін"
              value={login}
              onChange={(e) => setLogin(e.target.value)}
              disabled={isDissolving}
              autoComplete="username"
            />
          </div>

          <div>
            <label
              htmlFor="auth-password"
              style={{
                display: 'block',
                fontSize: '0.8rem',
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
              id="auth-password"
              type="password"
              className="hex-input"
              placeholder="Введіть пароль"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isDissolving}
              autoComplete="current-password"
            />
          </div>

          {error && (
            <div
              style={{
                padding: '10px 12px',
                background: 'rgba(92, 22, 34, 0.75)',
                border: '1px solid var(--crimson-accent)',
                color: '#ffd6dc',
                fontSize: '0.84rem',
                lineHeight: 1.4
              }}
            >
              {error}
            </div>
          )}

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              marginTop: '8px'
            }}
          >
            <button type="submit" className="hex-btn" disabled={isDissolving} style={{ width: '100%' }}>
              Увійти
            </button>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                color: 'var(--gold-dark)',
                fontSize: '0.75rem',
                textTransform: 'uppercase',
                letterSpacing: '0.12em'
              }}
            >
              <span style={{ flex: 1, height: '1px', background: 'rgba(120, 90, 40, 0.45)' }} />
              <span>або</span>
              <span style={{ flex: 1, height: '1px', background: 'rgba(120, 90, 40, 0.45)' }} />
            </div>

            <button
              type="button"
              className="hex-btn hex-btn-cyan"
              onClick={handleRegisterClick}
              disabled={isDissolving}
              style={{ width: '100%' }}
            >
              Зареєструватися
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}