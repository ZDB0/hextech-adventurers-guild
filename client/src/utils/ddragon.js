// Офіційний CDN Riot Data Dragon для завантаження іконок чемпіонів, сплеш-артів та предметів
export const DEFAULT_DDRAGON_VERSION = '14.23.1';

let activeVersion = DEFAULT_DDRAGON_VERSION;

const CHAMPION_ID_MAP = {
  FiddleSticks: 'Fiddlesticks',
  Wukong: 'MonkeyKing',
  'Nunu & Willump': 'Nunu',
  'Lee Sin': 'LeeSin',
  'Miss Fortune': 'MissFortune'
};

export function normalizeChampionId(rawId) {
  if (!rawId) return 'Aatrox';
  if (CHAMPION_ID_MAP[rawId]) return CHAMPION_ID_MAP[rawId];
  return rawId.replace(/[^a-zA-Z0-9]/g, '');
}

export function setDdragonVersion(version) {
  if (version && typeof version === 'string') {
    activeVersion = version;
  }
}

export function getDdragonVersion() {
  return activeVersion;
}

export function getChampionSquareUrl(championId, version = activeVersion) {
  const cleanId = normalizeChampionId(championId);
  return `https://ddragon.leagueoflegends.com/cdn/${version}/img/champion/${cleanId}.png`;
}

export function getChampionSplashUrl(championId, skinNum = 0) {
  const cleanId = normalizeChampionId(championId);
  return `https://ddragon.leagueoflegends.com/cdn/img/champion/splash/${cleanId}_${skinNum}.jpg`;
}

export function getItemIconUrl(itemId, version = activeVersion) {
  if (!itemId || itemId === 0) return null;
  return `https://ddragon.leagueoflegends.com/cdn/${version}/img/item/${itemId}.png`;
}

// 4 чемпіони у вступному інтерактивному коміксі
export const COMIC_CHAMPIONS = [
  {
    id: 'Nocturne',
    uaName: 'Ноктюрн',
    role: 'Кошмар Вічності',
    accent: '#9b59b6'
  },
  {
    id: 'Caitlyn',
    uaName: 'Кейтлін',
    role: 'Шериф Пілтовера',
    accent: '#3498db'
  },
  {
    id: 'Nunu',
    uaName: 'Нуну',
    role: 'Хлопчик і його Єті',
    accent: '#1abc9c'
  },
  {
    id: 'Aurora',
    uaName: 'Аврора',
    role: 'Відьма між Світами',
    accent: '#e67e22'
  }
];

export const INTRO_CHAMPIONS = COMIC_CHAMPIONS;

// 10 заготовлених ворожих чемпіонів (використовуються, якщо Riot ID не прив'язаний)
export const FALLBACK_ENEMY_CHAMPIONS = [
  { id: 'Darius', name: 'Даріус (Darius)' },
  { id: 'Zed', name: 'Зед (Zed)' },
  { id: 'Thresh', name: 'Треш (Thresh)' },
  { id: 'Ahri', name: 'Арі (Ahri)' },
  { id: 'Lux', name: 'Люкс (Lux)' },
  { id: 'Yasuo', name: 'Ясуо (Yasuo)' },
  { id: 'Jinx', name: 'Джинкс (Jinx)' },
  { id: 'Katarina', name: 'Катаріна (Katarina)' },
  { id: 'LeeSin', name: 'Лі Сін (Lee Sin)' },
  { id: 'Mordekaiser', name: 'Мордекайзер (Mordekaiser)' }
];

export const FALLBACK_ENEMIES = FALLBACK_ENEMY_CHAMPIONS;

// 10 доступних образів у магазині скінів та їх ціни
export const SHOP_SKINS = [
  { id: 'Lillia', uaName: 'Лілія', enName: 'Lillia', price: 3, role: 'Лісник / Маг' },
  { id: 'MissFortune', uaName: 'Міс Фортуна', enName: 'Miss Fortune', price: 4, role: 'Стрілець' },
  { id: 'Neeko', uaName: 'Ніко', enName: 'Neeko', price: 5, role: 'Маг / Ілюзіоніст' },
  { id: 'Jayce', uaName: 'Джейс', enName: 'Jayce', price: 6, role: 'Винахідник Пілтовера' },
  { id: 'Xayah', uaName: 'Шая', enName: 'Xayah', price: 8, role: 'Бунтівниця Вастаї' },
  { id: 'Akshan', uaName: 'Акшан', enName: 'Akshan', price: 9, role: 'Вартовий Світла' },
  { id: 'Shaco', uaName: 'Шако', enName: 'Shaco', price: 10, role: 'Демонічний Блазень' },
  { id: 'Pyke', uaName: 'Пайк', enName: 'Pyke', price: 12, role: 'Різник Кривавої Гавані' },
  { id: 'Nocturne', uaName: 'Ноктюрн', enName: 'Nocturne', price: 14, role: 'Вічний Кошмар' },
  { id: 'Yone', uaName: 'Йоне', enName: 'Yone', price: 15, role: 'Незабутий' }
];