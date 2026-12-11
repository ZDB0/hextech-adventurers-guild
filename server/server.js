import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();



const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Мапа регіональних маршрутів Riot API 
const REGIONAL_ROUTING = {
  EUW: 'europe',
  EUNE: 'europe',
  TR: 'europe',
  RU: 'europe',
  NA: 'americas',
  BR: 'americas',
  LAN: 'americas',
  LAS: 'americas',
  KR: 'asia',
  JP: 'asia',
  OCE: 'sea'
};

// Кеш актуальної версії Data Dragon
let cachedDdragonVersion = '15.24.1';
let lastVersionFetch = 0;

async function getLatestDdragonVersion() {
  const now = Date.now();
  if (now - lastVersionFetch < 1000 * 60 * 60 && cachedDdragonVersion) {
    return cachedDdragonVersion;
  }
  try {
    const res = await fetch('https://ddragon.leagueoflegends.com/api/versions.json');
    if (res.ok) {
      const versions = await res.json();
      if (Array.isArray(versions) && versions.length > 0) {
        cachedDdragonVersion = versions[0];
        lastVersionFetch = now;
      }
    }
  } catch (err) {
    console.warn('Не вдалося оновити версію Data Dragon:', err.message);
  }
  return cachedDdragonVersion;
}

function formatGameMode(queueId, gameMode) {
  const queues = {
    420: 'Ranked Solo/Duo',
    440: 'Ranked Flex',
    400: 'Normal Draft',
    430: 'Normal Blind',
    450: 'ARAM',
    490: 'Quickplay',
    1700: 'Arena',
    1900: 'URF'
  };
  return queues[queueId] || gameMode || 'Summoner’s Rift';
}

function formatMapName(mapId) {
  if (mapId === 11) return "Summoner's Rift";
  if (mapId === 12) return 'Howling Abyss';
  if (mapId === 30) return 'Rings of Wrath (Arena)';
  return "Summoner's Rift";
}

function formatDuration(seconds = 0) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', hasApiKey: Boolean(process.env.RIOT_API_KEY) });
});

app.get('/api/lol/matches/:region/:gameName/:tagLine', async (req, res) => {
  const apiKey = (process.env.RIOT_API_KEY || '').trim();
  if (!apiKey || apiKey === 'YOUR_RIOT_API_KEY_HERE') {
    return res.status(500).json({
      error: 'На сервері не налаштовано RIOT_API_KEY у файлі server/.env.'
    });
  }

  const regionUpper = String(req.params.region || 'EUNE').toUpperCase();
  const regionalHost = REGIONAL_ROUTING[regionUpper] || 'europe';
  const cleanGameName = String(req.params.gameName || '').trim().replace(/#.*$/, '');
  const cleanTagLine = String(req.params.tagLine || '').trim().replace(/^#/, '');

  const headers = { 'X-Riot-Token': apiKey };

  try {
    // 1. Отримуємо PUUID за Riot ID (account-v1)
    const accountUrl = `https://${regionalHost}.api.riotgames.com/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(
      cleanGameName
    )}/${encodeURIComponent(cleanTagLine)}`;

    console.log(`[Riot API] Запит акаунта: ${accountUrl}`);
    const accountRes = await fetch(accountUrl, { headers });

    if (!accountRes.ok) {
      const errBody = await accountRes.text();
      console.error(`[Riot API] Помилка ${accountRes.status}:`, errBody);

      if (accountRes.status === 401 || accountRes.status === 403) {
        return res.status(401).json({
          error: 'Недійсний або прострочений RIOT_API_KEY на сервері.'
        });
      }
      if (accountRes.status === 404) {
        return res.status(404).json({
          error: `Гравця ${cleanGameName}#${cleanTagLine} не знайдено. Перевірте великі/малі літери (наприклад, I та l) і тег.`
        });
      }
      if (accountRes.status === 429) {
        return res.status(429).json({
          error: 'Перевищено ліміт запитів Riot API. Зачекайте 10 секунд і спробуйте знову.'
        });
      }
      return res.status(accountRes.status).json({
        error: `Помилка Riot API (${accountRes.status}).`
      });
    }

    const accountData = await accountRes.json();
    const { puuid, gameName, tagLine } = accountData;

    // 2. Отримуємо список останніх 8 матчів (match-v5)
    const matchIdsUrl = `https://${regionalHost}.api.riotgames.com/lol/match/v5/matches/by-puuid/${encodeURIComponent(
      puuid
    )}/ids?start=0&count=8`;

    const matchIdsRes = await fetch(matchIdsUrl, { headers });
    const matchIds = matchIdsRes.ok ? await matchIdsRes.json() : [];

    // 3. Завантажуємо деталі кожного матчу паралельно
    const matchDetailsList = await Promise.all(
      (Array.isArray(matchIds) ? matchIds : []).map(async (matchId) => {
        try {
          const detailUrl = `https://${regionalHost}.api.riotgames.com/lol/match/v5/matches/${encodeURIComponent(
            matchId
          )}`;
          const detailRes = await fetch(detailUrl, { headers });
          if (!detailRes.ok) return null;
          return await detailRes.json();
        } catch {
          return null;
        }
      })
    );

    const validMatches = matchDetailsList.filter(Boolean);
    const champStatsMap = new Map();
    const enemyChampionsMap = new Map();
    const formattedMatches = [];

    for (const match of validMatches) {
      const info = match.info;
      if (!info || !Array.isArray(info.participants)) continue;

      const me = info.participants.find((p) => p.puuid === puuid);
      if (!me) continue;

      // Підрахунок статистики зіграних чемпіонів гравця
      const champName = me.championName;
      const prevStat = champStatsMap.get(champName) || {
        championName: champName,
        games: 0,
        wins: 0
      };
      prevStat.games += 1;
      if (me.win) prevStat.wins += 1;
      champStatsMap.set(champName, prevStat);

      // Збір ворожих чемпіонів з матчів для мапи Summoner's Rift
      for (const p of info.participants) {
        if (p.teamId !== me.teamId && p.championName && !enemyChampionsMap.has(p.championName)) {
          enemyChampionsMap.set(p.championName, {
            id: p.championName,
            name: p.championName
          });
        }
      }

      const cs = (me.totalMinionsKilled || 0) + (me.neutralMinionsKilled || 0);
      const dateObj = info.gameEndTimestamp
        ? new Date(info.gameEndTimestamp)
        : new Date(info.gameCreation || Date.now());

      formattedMatches.push({
        matchId: match.metadata?.matchId || String(info.gameId),
        win: Boolean(me.win),
        championName: me.championName,
        champLevel: me.champLevel || 1,
        gameMode: formatGameMode(info.queueId, info.gameMode),
        mapName: formatMapName(info.mapId),
        kills: me.kills ?? 0,
        deaths: me.deaths ?? 0,
        assists: me.assists ?? 0,
        items: [
          me.item0 || 0,
          me.item1 || 0,
          me.item2 || 0,
          me.item3 || 0,
          me.item4 || 0,
          me.item5 || 0,
          me.item6 || 0
        ],
        goldEarned: me.goldEarned || 0,
        cs,
        duration: formatDuration(info.gameDuration || 0),
        date: dateObj.toLocaleDateString('uk-UA')
      });
    }

    const totalAnalyzed = formattedMatches.length || 1;
    const recentChampions = Array.from(champStatsMap.values())
      .sort((a, b) => b.games - a.games || b.wins - a.wins)
      .slice(0, 3)
      .map((item) => ({
        ...item,
        percentage: Math.round((item.games / totalAnalyzed) * 100)
      }));

    const enemyChampions = Array.from(enemyChampionsMap.values()).slice(0, 5);
    const ddragonVersion = await getLatestDdragonVersion();

    return res.json({
      puuid,
      region: regionUpper,
      gameName,
      tagLine,
      ddragonVersion,
      matches: formattedMatches,
      recentChampions,
      enemyChampions
    });
  } catch (err) {
    console.error('Внутрішня помилка проксі-сервера Riot:', err);
    return res.status(500).json({
      error: 'Помилка з’єднання із серверами Riot Games.'
    });
  }
});

app.listen(PORT, () => {
  console.log(`Hextech Riot Proxy сервер запущено на http://localhost:${PORT}`);
});