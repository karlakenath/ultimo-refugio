import { MAP_SIZE, TILE_TYPES } from './config.js';

// Gerador pseudo-aleatório determinístico (Mulberry32) para mapa consistente
function createRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Ruído suave simples para orgânica da clareira e neblina
function valueNoise2D(x, y, seed = 1337) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;

  const hash = (ix, iy) => {
    let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
    n = (n ^ (n >>> 13)) * 1274126177;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };

  const smooth = (t) => t * t * (3 - 2 * t);
  const u = smooth(xf);
  const v = smooth(yf);

  const a = hash(xi, yi);
  const b = hash(xi + 1, yi);
  const c = hash(xi, yi + 1);
  const d = hash(xi + 1, yi + 1);

  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}

export function generateWorld(seed = 2049) {
  const rng = createRng(seed);
  const center = Math.floor(MAP_SIZE / 2); // 14

  const tiles = [];

  for (let row = 0; row < MAP_SIZE; row++) {
    const tileRow = [];
    for (let col = 0; col < MAP_SIZE; col++) {
      const dx = col - center;
      const dy = row - center;
      const dist = Math.hypot(dx, dy);
      const angleNoise = valueNoise2D(col * 0.24, row * 0.24, seed) * 2.4 - 1.2;
      const effectiveDist = dist + angleNoise;

      let type = TILE_TYPES.DENSE_FOREST;
      let trees = [];
      let props = [];

      if (effectiveDist < 3.6) {
        type = TILE_TYPES.CLEARING_DIRT;
      } else if (effectiveDist < 6.4) {
        type = rng() < 0.22 ? TILE_TYPES.CLEARING_DIRT : TILE_TYPES.CLEARING_GRASS;
      } else if (effectiveDist < 8.1) {
        type = TILE_TYPES.FOREST_EDGE;
      } else {
        type = TILE_TYPES.DENSE_FOREST;
      }

      if (effectiveDist >= 2.2 && effectiveDist <= 6.6) {
        if ((Math.abs(dx) <= 0.7 && dy > 1.5 && dy < 6.5) || (Math.abs(dy) <= 0.7 && dx > 1.5 && dx < 6.2)) {
          type = TILE_TYPES.CLEARING_PATH;
        }
      }

      const fogNoise = valueNoise2D(col * 0.35, row * 0.35, seed + 77) * 1.1;
      const fogDist = dist + fogNoise * 0.75;
      let fog = 0;
      if (fogDist > 6.6) {
        fog = Math.min(1, Math.max(0, (fogDist - 6.6) / 3.1));
      }

      if (type === TILE_TYPES.DENSE_FOREST) {
        const count = 2 + (rng() > 0.55 ? 1 : 0);
        for (let i = 0; i < count; i++) {
          trees.push({
            ox: (rng() - 0.5) * 24,
            oy: (rng() - 0.5) * 12,
            scale: 0.78 + rng() * 0.55,
            variant: rng() < 0.72 ? 'pine' : rng() < 0.88 ? 'dead' : 'birch',
            shade: (rng() - 0.5) * 0.18,
          });
        }
      } else if (type === TILE_TYPES.FOREST_EDGE) {
        if (rng() < 0.72) {
          trees.push({
            ox: (rng() - 0.5) * 18,
            oy: (rng() - 0.5) * 10,
            scale: 0.68 + rng() * 0.45,
            variant: rng() < 0.68 ? 'pine' : 'dead',
            shade: (rng() - 0.5) * 0.16,
          });
        }
        if (rng() < 0.35) {
          props.push({
            kind: rng() < 0.5 ? 'stump' : 'rock',
            ox: (rng() - 0.5) * 18,
            oy: (rng() - 0.5) * 8,
            scale: 0.7 + rng() * 0.5,
          });
        }
      } else if (type === TILE_TYPES.CLEARING_GRASS && dist > 3.8 && rng() < 0.18) {
        props.push({
          kind: rng() < 0.55 ? 'bush' : 'rock',
          ox: (rng() - 0.5) * 18,
          oy: (rng() - 0.5) * 8,
          scale: 0.65 + rng() * 0.45,
        });
      }

      tileRow.push({
        col,
        row,
        type,
        fog,
        elevation: type === TILE_TYPES.DENSE_FOREST ? 2 : 0,
        tint: (rng() - 0.5) * 10,
        trees,
        props,
        structureId: null,
      });
    }
    tiles.push(tileRow);
  }

  // Estruturas iniciais na clareira
  const structures = [
    {
      id: 'treehouse-hq',
      kind: 'treehouse',
      name: 'Casa na Árvore',
      subtitle: 'Abrigo Central · Nível 1',
      description:
        'Núcleo fortificado erguido sobre um carvalho ancestral. Abriga os dormitórios elevados, vigia perimetral e estoque emergencial.',
      col: center - 1,
      row: center - 1,
      width: 2,
      height: 2,
      integrity: 94,
      maxIntegrity: 100,
      repairable: true,
      repairCost: { wood: 4, scrap: 2 },
      capacity: 10,
      lightRadius: 185,
      progress: 0,
    },
    {
      id: 'campfire-01',
      kind: 'campfire',
      name: 'Fogueira Comunitária',
      subtitle: 'Ponto de Encontro · Acesa',
      description:
        'Mantém o moral do grupo estável e afasta ameaças noturnas na clareira. Serve para aquecer comida e ferver água.',
      col: center + 1,
      row: center + 1,
      width: 1,
      height: 1,
      integrity: 100,
      maxIntegrity: 100,
      lightRadius: 150,
      progress: 0,
    },
    {
      id: 'depot-01',
      kind: 'depot',
      name: 'Depósito Improvisado',
      subtitle: 'Armazenamento · Lona e Zinco',
      description:
        'Abriga tábuas, sucata metálica, galões de água e munição protegidos da umidade da mata. Sobreviventes trazem coletas para cá.',
      col: center - 3,
      row: center + 1,
      width: 1,
      height: 1,
      integrity: 86,
      maxIntegrity: 100,
      repairable: true,
      repairCost: { wood: 3 },
      lightRadius: 55,
      progress: 0,
    },
    {
      id: 'watchpost-01',
      kind: 'watchpost',
      name: 'Barricada Norte',
      subtitle: 'Posto de Vigia · Perímetro',
      description:
        'Estacas de madeira e sucata retorcida protegendo a trilha principal contra invasões vindas da floresta.',
      col: center,
      row: center - 4,
      width: 1,
      height: 1,
      integrity: 74,
      maxIntegrity: 100,
      repairable: true,
      repairCost: { wood: 3, scrap: 1 },
      lightRadius: 85,
      rangeTiles: 3.4,
      progress: 0,
    },
  ];

  for (const s of structures) {
    for (let r = s.row; r < s.row + s.height; r++) {
      for (let c = s.col; c < s.col + s.width; c++) {
        if (tiles[r] && tiles[r][c]) {
          tiles[r][c].structureId = s.id;
          tiles[r][c].trees = [];
          tiles[r][c].props = [];
          tiles[r][c].fog = 0;
        }
      }
    }
  }

  // 6 Sobreviventes iniciais (população 6/10) com profissões, saúde, fome, energia e estado emocional
  const survivorTemplates = [
    {
      id: 'surv-1',
      name: 'Helena Vaz',
      profession: 'Construtor',
      health: 95,
      hunger: 22,
      energy: 86,
      condition: 'Saudável',
      coatColor: '#566454',
      homeCol: center + 0.3,
      homeRow: center + 1.5,
      bio: 'Ex-engenheira civil. Coordena as obras, manutenção de muralhas e a oficina.',
    },
    {
      id: 'surv-2',
      name: 'Marcos Silva',
      profession: 'Guarda',
      health: 86,
      hunger: 28,
      energy: 82,
      condition: 'Saudável',
      coatColor: '#48505a',
      homeCol: center + 0.2,
      homeRow: center - 3.2,
      bio: 'Guarnece torres de vigia e patrulha as bordas da clareira com lanterna.',
    },
    {
      id: 'surv-3',
      name: 'Dra. Clara Mendes',
      profession: 'Médico',
      health: 92,
      hunger: 18,
      energy: 88,
      condition: 'Saudável',
      coatColor: '#6b5349',
      homeCol: center - 1.6,
      homeRow: center + 1.3,
      bio: 'Raciona antibióticos e trata ferimentos e infecções na Enfermaria.',
    },
    {
      id: 'surv-4',
      name: 'Rafael Costa',
      profession: 'Coletor',
      health: 78,
      hunger: 36,
      energy: 74,
      condition: 'Arranhado',
      coatColor: '#6d5e43',
      homeCol: center + 2.6,
      homeRow: center - 0.5,
      bio: 'Trabalha nas hortas, coletores de chuva e busca madeira na borda da mata.',
    },
    {
      id: 'surv-5',
      name: 'Beatriz Rocha',
      profession: 'Construtor',
      health: 90,
      hunger: 25,
      energy: 80,
      condition: 'Saudável',
      coatColor: '#5c4d4a',
      homeCol: center - 2.4,
      homeRow: center + 0.6,
      bio: 'Improvisa reforços metálicos, munição na oficina e reparos estruturais.',
    },
    {
      id: 'surv-6',
      name: 'Tiago Moura',
      profession: 'Guarda',
      health: 64,
      hunger: 42,
      energy: 68,
      condition: 'Ferido',
      coatColor: '#3f4b46',
      homeCol: center + 2.2,
      homeRow: center + 2.4,
      bio: 'Batedor atento. Sofreu um corte em patrulha e precisa de cuidados médicos.',
    },
  ];

  const survivors = survivorTemplates.map((s, idx) => ({
    ...s,
    isGuard: s.profession === 'Guarda',
    mood: s.health < 70 ? 'Ferido' : 'Estável',
    col: s.homeCol,
    row: s.homeRow,
    targetCol: s.homeCol,
    targetRow: s.homeRow,
    speed: 0.85 + (idx % 3) * 0.1,
    walkPhase: idx * 1.1,
    facing: 1,
    aiState: 'idle',
    aiTimer: 0.8 + idx * 0.6,
    workTargetId: null,
    carrying: null, // { resource: 'wood'|'food'|..., amount: number }
    onExpedition: false,
    equipment: {
      weapon: null,
      armor: null,
      pack: null,
    },
    activity: 'Aguardando rotina',
  }));

  // Cão de Guarda ("Koda") que patrulha o perímetro e alerta a direção da próxima horda
  const dog = {
    id: 'dog-koda',
    name: 'Koda',
    subtitle: 'Cão de Guarda · Alerta de Perímetro',
    bio: 'Pastor mestiço treinado para farejar infectados na mata. Patrulha as bordas e late indicando de onde a próxima horda surgirá.',
    col: center + 1.8,
    row: center - 2.4,
    targetCol: center + 1.8,
    targetRow: center - 2.4,
    speed: 1.45,
    walkPhase: 0,
    facing: 1,
    barkTimer: 0,
    alertActive: false,
    alertDir: null,
    attackCooldown: 0,
    waitTimer: 1.0,
    onExpedition: false,
    activity: 'Patrulhando o perímetro da clareira',
  };

  return {
    size: MAP_SIZE,
    center,
    tiles,
    structures,
    survivors,
    dog,
    enemies: [],
    projectiles: [],
    explosions: [],
    dustBursts: [],
    floatingTexts: [],
  };
}
