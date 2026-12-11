import React, { useState } from 'react';
import {
  SHOP_SKINS,
  getChampionSplashUrl,
  getChampionSquareUrl
} from '../utils/ddragon';
import { soundEngine } from '../utils/soundEngine';

export default function ShopModal({ user, onBuySkin, onSelectSkin, onClose }) {
  const [feedbackMessage, setFeedbackMessage] = useState('');

  const coins = user?.coins ?? 0;
  const ownedSkins = Array.isArray(user?.ownedSkins) ? user.ownedSkins : [];
  const selectedSkin = user?.selectedSkin || null;

  const handlePurchase = (skin) => {
    if (ownedSkins.includes(skin.id)) return;
    if (coins < skin.price) {
      setFeedbackMessage(
        `Недостатньо монет для образу «${skin.uaName}». Потрібно ${skin.price}, у вас — ${coins}.`
      );
      return;
    }

    soundEngine.playCoin();
    setFeedbackMessage(`Ви придбали та обрали образ «${skin.uaName}»!`);
    onBuySkin(skin);
  };

  const handleEquip = (skin) => {
    soundEngine.playDialogClick();
    if (selectedSkin === skin.id) {
      setFeedbackMessage(`Образ «${skin.uaName}» знято.`);
      onSelectSkin(null);
    } else {
      setFeedbackMessage(`Образ «${skin.uaName}» встановлено активним!`);
      onSelectSkin(skin.id);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="hex-panel"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '1120px',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden'
        }}
      >
        {/* Шапка магазину */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
            padding: '22px 28px',
            borderBottom: '1px solid rgba(200, 170, 110, 0.3)',
            background: 'rgba(4, 12, 24, 0.92)'
          }}
        >
          <div>
            <p
              style={{
                fontSize: '0.74rem',
                letterSpacing: '0.2em',
                textTransform: 'uppercase',
                color: 'var(--hextech-cyan)',
                fontWeight: 700
              }}
            >
              Арсенал Спілки Авантюристів
            </p>
            <h2 className="hex-title" style={{ fontSize: '1.5rem', marginTop: '2px' }}>
              Магазин скінів чемпіонів
            </h2>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div className="coin-badge">
              <span className="coin-icon" />
              <span>{coins} монет</span>
            </div>

            <button
              type="button"
              className="hex-btn"
              onClick={() => {
                soundEngine.playDialogClick();
                onClose();
              }}
              style={{ padding: '9px 18px' }}
            >
              Закрити ✕
            </button>
          </div>
        </div>

        {/* Інформаційне повідомлення про покупку / зміну образу */}
        {feedbackMessage && (
          <div
            style={{
              padding: '10px 28px',
              background: 'rgba(10, 50, 77, 0.85)',
              borderBottom: '1px solid var(--hextech-cyan)',
              color: '#a6fff8',
              fontSize: '0.86rem',
              fontWeight: 600
            }}
          >
            {feedbackMessage}
          </div>
        )}

        {/* Сітка з 10 чемпіонів */}
        <div
          style={{
            padding: '24px 28px',
            overflowY: 'auto',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(235px, 1fr))',
            gap: '18px'
          }}
        >
          {SHOP_SKINS.map((skin) => {
            const isOwned = ownedSkins.includes(skin.id);
            const isEquipped = selectedSkin === skin.id;
            const canAfford = coins >= skin.price;

            return (
              <div
                key={skin.id}
                style={{
                  background: isEquipped
                    ? 'linear-gradient(180deg, rgba(12, 48, 72, 0.95) 0%, rgba(5, 14, 26, 0.98) 100%)'
                    : 'rgba(6, 15, 29, 0.92)',
                  border: isEquipped
                    ? '2px solid var(--hextech-cyan)'
                    : isOwned
                    ? '1px solid var(--gold-primary)'
                    : '1px solid rgba(120, 90, 40, 0.45)',
                  boxShadow: isEquipped ? '0 0 24px rgba(10, 200, 185, 0.35)' : 'none',
                  display: 'flex',
                  flexDirection: 'column',
                  overflow: 'hidden',
                  transition: 'transform 0.2s ease'
                }}
              >
                {/* Сплеш-арт чемпіона */}
                <div style={{ position: 'relative', height: '148px', overflow: 'hidden' }}>
                  <img
                    src={getChampionSplashUrl(skin.id, 0)}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = getChampionSquareUrl(skin.id);
                    }}
                    alt={skin.uaName}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      objectPosition: 'center top',
                      filter: !isOwned && !canAfford ? 'grayscale(45%) brightness(0.8)' : 'none'
                    }}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background:
                        'linear-gradient(180deg, transparent 40%, rgba(6, 15, 29, 0.98) 100%)'
                    }}
                  />

                  {/* Ціна або статус у верхньому правому куті */}
                  <div
                    style={{
                      position: 'absolute',
                      top: '10px',
                      right: '10px',
                      padding: '4px 10px',
                      background: 'rgba(1, 10, 19, 0.88)',
                      border: `1px solid ${isOwned ? 'var(--hextech-cyan)' : 'var(--gold-primary)'}`,
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      color: isOwned ? '#7ef9f0' : '#ffd875'
                    }}
                  >
                    {isOwned ? (
                      <span>{isEquipped ? 'АКТИВНИЙ' : 'У КОЛЕКЦІЇ'}</span>
                    ) : (
                      <>
                        <span className="coin-icon" style={{ width: '13px', height: '13px' }} />
                        <span>{skin.price}</span>
                      </>
                    )}
                  </div>
                </div>

                {/* Назва, роль та кнопка дії */}
                <div
                  style={{
                    padding: '12px 14px 16px',
                    display: 'flex',
                    flexDirection: 'column',
                    flex: 1,
                    justifyContent: 'space-between',
                    gap: '12px'
                  }}
                >
                  <div>
                    <div
                      style={{
                        fontFamily: 'var(--font-display)',
                        fontWeight: 700,
                        fontSize: '1.05rem',
                        color: 'var(--gold-bright)'
                      }}
                    >
                      {skin.uaName}
                    </div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--gold-muted)', marginTop: '2px' }}>
                      {skin.enName} • {skin.role}
                    </div>
                  </div>

                  {!isOwned ? (
                    <button
                      type="button"
                      className="hex-btn"
                      onClick={() => handlePurchase(skin)}
                      disabled={!canAfford}
                      style={{ width: '100%', padding: '9px 12px', fontSize: '0.82rem' }}
                    >
                      {canAfford ? `Купити за ${skin.price} монет` : `Потрібно ${skin.price} монет`}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className={`hex-btn ${isEquipped ? 'hex-btn-cyan' : ''}`}
                      onClick={() => handleEquip(skin)}
                      style={{ width: '100%', padding: '9px 12px', fontSize: '0.82rem' }}
                    >
                      {isEquipped ? 'Обрано ✓ (Зняти)' : 'Обрати образ'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}