// Логічна мапа Summoner's Rift (нормалізована система координат 0..1000 x 0..1000)
// Визначає прохідні лінії, річку, стежки джунглів, бази та непрохідні стіни лісу.

export const RIFT_SIZE = 1000;

export const BLUE_FOUNTAIN_SPAWN = { x: 115, y: 885 };
export const RED_NEXUS_POS = { x: 885, y: 115 };

// Допоміжна функція відстані від точки (px, py) до відрізка (x1, y1)-(x2, y2)
function distToSegment(px, py, x1, y1, x2, y2) {
  const l2 = (x2 - x1) ** 2 + (y2 - y1) ** 2;
  if (l2 === 0) return Math.hypot(px - x1, py - y1);
  let t = ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * (x2 - x1)), py - (y1 + t * (y2 - y1)));
}

// Усі прохідні коридори Summoner's Rift: [x1, y1, x2, y2, halfWidth, type]
export const WALKABLE_SEGMENTS = [
  // Top Lane (ліва вертикаль, верхній вигин, верхня горизонталь)
  [105, 840, 105, 220, 44, 'lane'],
  [105, 220, 220, 105, 48, 'lane'],
  [220, 105, 840, 105, 44, 'lane'],

  // Bot Lane (нижня горизонталь, правий вигин, права вертикаль)
  [160, 895, 780, 895, 44, 'lane'],
  [780, 895, 895, 780, 48, 'lane'],
  [895, 780, 895, 160, 44, 'lane'],

  // Mid Lane (головна діагональ)
  [160, 840, 840, 160, 46, 'lane'],

  // River (річка від верхнього-лівого до нижнього-правого краю)
  [195, 195, 805, 805, 44, 'river'],

  // Лісові стежки синьої половини (верхній ліс: Вовки, Синій баф, Громп)
  [200, 720, 270, 560, 30, 'jungle'],
  [270, 560, 220, 410, 30, 'jungle'],
  [220, 410, 115, 410, 28, 'jungle'],
  [270, 560, 415, 585, 30, 'jungle'],
  [220, 410, 330, 330, 30, 'jungle'],

  // Лісові стежки синьої половини (нижній ліс: Птахи, Червоний баф, Краги)
  [280, 800, 440, 730, 30, 'jungle'],
  [440, 730, 590, 780, 30, 'jungle'],
  [590, 780, 590, 885, 28, 'jungle'],
  [440, 730, 415, 585, 30, 'jungle'],
  [590, 780, 670, 670, 30, 'jungle'],

  // Лісові стежки червоної половини (верхній ліс: Птахи, Червоний баф, Краги)
  [410, 115, 410, 220, 28, 'jungle'],
  [410, 220, 560, 270, 30, 'jungle'],
  [560, 270, 720, 200, 30, 'jungle'],
  [560, 270, 585, 415, 30, 'jungle'],
  [410, 220, 330, 330, 30, 'jungle'],

  // Лісові стежки червоної половини (нижній ліс: Вовки, Синій баф, Громп)
  [885, 590, 780, 590, 28, 'jungle'],
  [780, 590, 730, 440, 30, 'jungle'],
  [730, 440, 800, 280, 30, 'jungle'],
  [730, 440, 585, 415, 30, 'jungle'],
  [780, 590, 670, 670, 30, 'jungle']
];

// Круглі зони (Бази, лігва Барона та Дракона)
export const WALKABLE_CIRCLES = [
  { x: 135, y: 865, r: 125, type: 'base' }, // Blue Base
  { x: 865, y: 135, r: 125, type: 'base' }, // Red Base
  { x: 315, y: 315, r: 46, type: 'pit' },   // Baron Nashor Pit
  { x: 685, y: 685, r: 46, type: 'pit' }    // Dragon Pit
];

// Перевірка, чи є точка (x, y) прохідною (не стіна лісу)
export function isPointWalkable(x, y, margin = 12) {
  if (x < margin || x > RIFT_SIZE - margin || y < margin || y > RIFT_SIZE - margin) {
    return false;
  }

  for (const circle of WALKABLE_CIRCLES) {
    if (Math.hypot(x - circle.x, y - circle.y) <= circle.r - margin * 0.4) {
      return true;
    }
  }

  for (const [x1, y1, x2, y2, halfWidth] of WALKABLE_SEGMENTS) {
    if (distToSegment(x, y, x1, y1, x2, y2) <= halfWidth - margin * 0.35) {
      return true;
    }
  }

  return false;
}

// Плавне ковзання вздовж стін лісу при русі гравця
export function resolveMapMovement(oldX, oldY, nextX, nextY, playerRadius = 13) {
  if (isPointWalkable(nextX, nextY, playerRadius)) {
    return { x: nextX, y: nextY };
  }
  if (isPointWalkable(nextX, oldY, playerRadius)) {
    return { x: nextX, y: oldY };
  }
  if (isPointWalkable(oldX, nextY, playerRadius)) {
    return { x: oldX, y: nextY };
  }
  return { x: oldX, y: oldY };
}

// Попередньо перевірені прохідні точки для генерації синіх квестів і червоних ворогів
const CANDIDATE_SPAWN_NODES = [
  { x: 105, y: 630, zone: 'Top Lane (Синя сторона)' },
  { x: 105, y: 370, zone: 'Верхній берег Top Lane' },
  { x: 220, y: 105, zone: 'Північний вигин Top Lane' },
  { x: 520, y: 105, zone: 'Центр Top Lane' },
  { x: 740, y: 105, zone: 'Підступи до червоної бази (Top)' },
  { x: 360, y: 895, zone: 'Нижній прохід Bot Lane' },
  { x: 640, y: 895, zone: 'Центр Bot Lane' },
  { x: 895, y: 760, zone: 'Південний вигин Bot Lane' },
  { x: 895, y: 480, zone: 'Східний коридор Bot Lane' },
  { x: 895, y: 260, zone: 'Підступи до червоної бази (Bot)' },
  { x: 330, y: 670, zone: 'Синя половина Mid Lane' },
  { x: 500, y: 500, zone: 'Центр Ущелини (Mid)' },
  { x: 670, y: 330, zone: 'Червона половина Mid Lane' },
  { x: 315, y: 315, zone: 'Лігво Барона Нашора' },
  { x: 685, y: 685, zone: 'Лігво Стихійного Дракона' },
  { x: 270, y: 560, zone: 'Синій ліс (Вартові)' },
  { x: 440, y: 730, zone: 'Нижній синій ліс' },
  { x: 560, y: 270, zone: 'Верхній червоний ліс' },
  { x: 730, y: 440, zone: 'Нижній червоний ліс' }
];

// Генерація неперетинних синіх кружечків (квестів) і червоних кружечків (ворогів)
export function generateRiftEntities(enemyChampionsList, questCount = 5) {
  const shuffled = [...CANDIDATE_SPAWN_NODES].sort(() => Math.random() - 0.5);
  const used = [];

  const pickNode = () => {
    for (const node of shuffled) {
      const tooClose = used.some((u) => Math.hypot(u.x - node.x, u.y - node.y) < 115);
      if (!tooClose && isPointWalkable(node.x, node.y, 14)) {
        used.push(node);
        return node;
      }
    }
    const fallback = shuffled.find((n) => !used.includes(n)) || CANDIDATE_SPAWN_NODES[0];
    used.push(fallback);
    return fallback;
  };

  const quests = Array.from({ length: questCount }, (_, idx) => {
    const pos = pickNode();
    return {
      id: `quest-${idx + 1}`,
      type: 'quest',
      title: `Хекстек-аномалія #${idx + 1}`,
      zone: pos.zone,
      x: pos.x,
      y: pos.y,
      completed: false
    };
  });

  const enemies = enemyChampionsList.slice(0, 5).map((champ, idx) => {
    const pos = pickNode();
    return {
      id: `enemy-${idx + 1}`,
      type: 'enemy',
      championId: champ.id,
      championName: champ.name || champ.id,
      zone: pos.zone,
      x: pos.x,
      y: pos.y,
      defeated: false
    };
  });

  return { quests, enemies };
}

// Відмальовка деталізованої мінімапи Summoner's Rift на HTML5 Canvas
export function renderRiftBackground(ctx, size) {
  const scale = size / RIFT_SIZE;

  // 1. Темний фентезі-ліс (непрохідні стіни)
  const bgGrad = ctx.createRadialGradient(size * 0.5, size * 0.5, size * 0.1, size * 0.5, size * 0.5, size * 0.75);
  bgGrad.addColorStop(0, '#0a191c');
  bgGrad.addColorStop(1, '#03080d');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, size, size);

  // Декоративні лісові кластери / контури стін
  ctx.save();
  ctx.strokeStyle = 'rgba(20, 54, 48, 0.55)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 10; i++) {
    ctx.beginPath();
    ctx.moveTo((size / 10) * i, 0);
    ctx.lineTo((size / 10) * i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, (size / 10) * i);
    ctx.lineTo(size, (size / 10) * i);
    ctx.stroke();
  }
  ctx.restore();

  // 2. Обвідка прохідних доріг (кам'яний бордюр)
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (const [x1, y1, x2, y2, halfWidth, type] of WALKABLE_SEGMENTS) {
    ctx.beginPath();
    ctx.moveTo(x1 * scale, y1 * scale);
    ctx.lineTo(x2 * scale, y2 * scale);
    ctx.lineWidth = (halfWidth * 2 + 10) * scale;
    ctx.strokeStyle = type === 'river' ? '#072a38' : '#1b262c';
    ctx.stroke();
  }

  // 3. Внутрішнє покриття доріг, лісу та річки
  for (const [x1, y1, x2, y2, halfWidth, type] of WALKABLE_SEGMENTS) {
    ctx.beginPath();
    ctx.moveTo(x1 * scale, y1 * scale);
    ctx.lineTo(x2 * scale, y2 * scale);
    ctx.lineWidth = halfWidth * 2 * scale;
    if (type === 'river') {
      ctx.strokeStyle = '#0d4f6b';
    } else if (type === 'jungle') {
      ctx.strokeStyle = '#182b29';
    } else {
      ctx.strokeStyle = '#26333a';
    }
    ctx.stroke();
  }

  // 4. Лігва Барона та Дракона
  for (const circle of WALKABLE_CIRCLES) {
    if (circle.type === 'pit') {
      ctx.beginPath();
      ctx.arc(circle.x * scale, circle.y * scale, circle.r * scale, 0, Math.PI * 2);
      ctx.fillStyle = '#0c435c';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#0ac8b9';
      ctx.stroke();
    }
  }

  // 5. Синя та Червона бази
  // Blue Base
  ctx.beginPath();
  ctx.arc(135 * scale, 865 * scale, 125 * scale, 0, Math.PI * 2);
  ctx.fillStyle = '#0e3552';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#0ac8b9';
  ctx.stroke();

  // Blue Nexus
  ctx.beginPath();
  ctx.arc(115 * scale, 885 * scale, 22 * scale, 0, Math.PI * 2);
  ctx.fillStyle = '#0ac8b9';
  ctx.fill();

  // Red Base
  ctx.beginPath();
  ctx.arc(865 * scale, 135 * scale, 125 * scale, 0, Math.PI * 2);
  ctx.fillStyle = '#47151f';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#e84057';
  ctx.stroke();

  // Red Nexus
  ctx.beginPath();
  ctx.arc(885 * scale, 115 * scale, 22 * scale, 0, Math.PI * 2);
  ctx.fillStyle = '#e84057';
  ctx.fill();

  // 6. Підписи ключових точок мапи
  ctx.font = `700 ${Math.max(10, Math.round(11 * scale))}px Cinzel, serif`;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(200, 170, 110, 0.55)';
  ctx.fillText('TOP', 110 * scale, 115 * scale);
  ctx.fillText('MID', 500 * scale, 470 * scale);
  ctx.fillText('BOT', 890 * scale, 895 * scale);
  ctx.fillStyle = 'rgba(10, 200, 185, 0.7)';
  ctx.fillText('BARON', 315 * scale, 319 * scale);
  ctx.fillText('DRAGON', 685 * scale, 689 * scale);

  ctx.restore();
}