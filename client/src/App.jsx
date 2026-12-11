import React, { useEffect, useState } from 'react';
import AuthScreen from './components/AuthScreen';
import EndGameModal from './components/EndGameModal';
import HomePage from './components/HomePage';
import IntroComic from './components/IntroComic';
import RiftGame from './components/RiftGame';
import ShopModal from './components/ShopModal';



const STORAGE_ACCOUNTS_KEY = 'hextech_guild_accounts';
const STORAGE_ACTIVE_LOGIN_KEY = 'hextech_guild_active_login';

function loadAccountsFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_ACCOUNTS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadActiveLoginFromStorage() {
  try {
    return localStorage.getItem(STORAGE_ACTIVE_LOGIN_KEY) || null;
  } catch {
    return null;
  }
}

export default function App() {
  const [accounts, setAccounts] = useState(() => loadAccountsFromStorage());
  const [activeLogin, setActiveLogin] = useState(() => loadActiveLoginFromStorage());

  const currentUser =
    accounts.find(
      (acc) => activeLogin && acc.login.toLowerCase() === activeLogin.toLowerCase()
    ) || null;

  // Екрани застосунку: 'auth' | 'intro' | 'home' | 'game'
  const [screen, setScreen] = useState(() => (currentUser ? 'home' : 'auth'));
  const [isShopOpen, setIsShopOpen] = useState(false);
  const [raidResult, setRaidResult] = useState(null);
  const [gameSessionKey, setGameSessionKey] = useState(1);

  // Синхронізація списку акаунтів у localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ACCOUNTS_KEY, JSON.stringify(accounts));
    } catch (err) {
      console.error('Не вдалося зберегти акаунти у localStorage:', err);
    }
  }, [accounts]);

  // Синхронізація активної сесії у localStorage
  useEffect(() => {
    try {
      if (activeLogin) {
        localStorage.setItem(STORAGE_ACTIVE_LOGIN_KEY, activeLogin);
      } else {
        localStorage.removeItem(STORAGE_ACTIVE_LOGIN_KEY);
      }
    } catch (err) {
      console.error('Не вдалося оновити сесію у localStorage:', err);
    }
  }, [activeLogin]);

  // Оновлення даних поточного користувача
  const updateCurrentUser = (updater) => {
    if (!activeLogin) return;
    setAccounts((prev) =>
      prev.map((acc) => {
        if (acc.login.toLowerCase() !== activeLogin.toLowerCase()) return acc;
        return typeof updater === 'function' ? updater(acc) : updater;
      })
    );
  };

  // Успішний вхід існуючого гравця
  const handleLoginSuccess = (matchedAccount) => {
    const normalized = { ...matchedAccount, isNewUser: false };
    setAccounts((prev) =>
      prev.map((acc) =>
        acc.login.toLowerCase() === normalized.login.toLowerCase() ? normalized : acc
      )
    );
    setActiveLogin(normalized.login);
    setScreen('home');
  };

  // Перехід до 4-етапного інтерактивного коміксу реєстрації
  const handleStartRegister = () => {
    setScreen('intro');
  };

  // Завершення реєстрації у таверні міста та вступ до Спілки Авантюристів
  const handleCompleteRegistration = (newAccount) => {
    setAccounts((prev) => [...prev, newAccount]);
    setActiveLogin(newAccount.login);
    setScreen('home');
  };

  // Покупка скіна в магазині
  const handleBuySkin = (skin) => {
    updateCurrentUser((prevUser) => {
      const owned = Array.isArray(prevUser.ownedSkins) ? prevUser.ownedSkins : [];
      if (owned.includes(skin.id) || (prevUser.coins ?? 0) < skin.price) {
        return prevUser;
      }
      return {
        ...prevUser,
        coins: (prevUser.coins ?? 0) - skin.price,
        ownedSkins: [...owned, skin.id],
        selectedSkin: skin.id
      };
    });
  };

  // Вибір або зняття купленого скіна
  const handleSelectSkin = (skinId) => {
    updateCurrentUser((prevUser) => ({
      ...prevUser,
      selectedSkin: skinId
    }));
  };

  // Нарахування монет за перемогу у Сапері (синій квест +2, червоний ворог +4)
  const handleEarnCoins = (amount) => {
    updateCurrentUser((prevUser) => ({
      ...prevUser,
      coins: (prevUser.coins ?? 0) + amount
    }));
  };

  // Запуск ігрової мапи Summoner's Rift
  const handleStartGame = () => {
    setRaidResult(null);
    setGameSessionKey((prev) => prev + 1);
    setScreen('game');
  };

  // Завершення рейду (VICTORY або DEFEAT)
  const handleFinishRaid = (result) => {
    setRaidResult(result);
  };

  // Повторний запуск нової вилазки в Ущелину
  const handlePlayAgain = () => {
    setRaidResult(null);
    setGameSessionKey((prev) => prev + 1);
    setScreen('game');
  };

  // Повернення на Головну сторінку після завершення рейду
  const handleReturnHome = () => {
    setRaidResult(null);
    setScreen('home');
  };

  // Вихід з акаунта
  const handleLogout = () => {
    setActiveLogin(null);
    setIsShopOpen(false);
    setRaidResult(null);
    setScreen('auth');
  };

  return (
    <>
      {screen === 'auth' && (
        <AuthScreen
          accounts={accounts}
          onLoginSuccess={handleLoginSuccess}
          onStartRegister={handleStartRegister}
        />
      )}

      {screen === 'intro' && (
        <IntroComic
          existingAccounts={accounts}
          onCompleteRegistration={handleCompleteRegistration}
        />
      )}

      {screen === 'home' && currentUser && (
        <HomePage
          user={currentUser}
          onUpdateUser={updateCurrentUser}
          onOpenShop={() => setIsShopOpen(true)}
          onStartGame={handleStartGame}
          onLogout={handleLogout}
        />
      )}

      {screen === 'game' && currentUser && (
        <RiftGame
          key={gameSessionKey}
          user={currentUser}
          onEarnCoins={handleEarnCoins}
          onFinishRaid={handleFinishRaid}
          onExitToHome={handleReturnHome}
        />
      )}

      {isShopOpen && currentUser && (
        <ShopModal
          user={currentUser}
          onBuySkin={handleBuySkin}
          onSelectSkin={handleSelectSkin}
          onClose={() => setIsShopOpen(false)}
        />
      )}

      {raidResult && currentUser && (
        <EndGameModal
          result={raidResult}
          totalCoins={currentUser.coins ?? 0}
          onPlayAgain={handlePlayAgain}
          onReturnHome={handleReturnHome}
        />
      )}
    </>
  );
}