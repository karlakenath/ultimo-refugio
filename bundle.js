// Gerado automaticamente por build.mjs — permite abrir index.html direto (file://) ou via servidor HTTP
(function () {
  "use strict";

  // ===== src/config.js =====
const MAP_SIZE = 28;
const TILE_WIDTH = 64;
const TILE_HEIGHT = 32;
const CAMERA_LIMITS = {
  minZoom: 0.55,
  maxZoom: 2.2,
  defaultZoomMobile: 0.95,
  defaultZoomTablet: 1.15,
};
const INITIAL_RESOURCES = {
  wood: 58,
  scrap: 32,
  food: 32,
  water: 28,
  ammo: 16,
  meds: 6,
  parts: 4,
  morale: 74,
  population: 6,
  maxPopulation: 10,
};
const DIFFICULTY_PRESETS = {
  survivor: {
    id: 'survivor',
    name: 'Sobrevivente',
    desc: 'Recursos equilibrados e hordas padrão. Ideal para a primeira colônia.',
    resourceMult: 1.0,
    hordeMult: 1.0,
  },
  veteran: {
    id: 'veteran',
    name: 'Veterano',
    desc: 'Recursos iniciais -20% e infectados 25% mais resistentes e agressivos.',
    resourceMult: 0.8,
    hordeMult: 1.25,
  },
  nightmare: {
    id: 'nightmare',
    name: 'Pesadelo',
    desc: 'Escassez severa (-35% recursos) e hordas 55% mais letais. Sem margem para erros.',
    resourceMult: 0.65,
    hordeMult: 1.55,
  },
};

// Duração de 1 dia completo no jogo (em segundos na velocidade 1x)
const DAY_DURATION_SECONDS = 96;

// Frações do dia (0.0 = 00:00, 0.25 = 06:00, 0.5 = 12:00, 0.75 = 18:00)
const TIME_PHASES = {
  dawnStart: 0.22,
  dayStart: 0.30,
  duskStart: 0.74,
  nightStart: 0.83,
};
const TILE_TYPES = {
  CLEARING_GRASS: 'clearing_grass',
  CLEARING_DIRT: 'clearing_dirt',
  CLEARING_PATH: 'clearing_path',
  FOREST_EDGE: 'forest_edge',
  DENSE_FOREST: 'dense_forest',
  ROCK: 'rock',
};
const PROFESSIONS = ['Construtor', 'Médico', 'Guarda', 'Coletor'];
const BUILDING_CATALOG = [
  {
    kind: 'wall',
    name: 'Muralha de Madeira',
    subtitle: 'Defesa Perimetral · Estacas',
    description: 'Paliçada de troncos afiados para conter invasões noturnas. Pode ser reparada quando danificada.',
    cost: { wood: 8 },
    repairCost: { wood: 3 },
    maxIntegrity: 100,
    lightRadius: 0,
    repairable: true,
    category: 'Defesa',
  },
  {
    kind: 'gate',
    name: 'Portão Reforçado',
    subtitle: 'Defesa · Passagem Blindada',
    description: 'Portão de madeira pesada com chapas de aço. Permite passagem dos sobreviventes mantendo o perímetro fechado.',
    cost: { wood: 12, scrap: 6 },
    repairCost: { wood: 4, scrap: 2 },
    maxIntegrity: 140,
    lightRadius: 45,
    repairable: true,
    category: 'Defesa',
  },
  {
    kind: 'watchtower',
    name: 'Torre de Vigia',
    subtitle: 'Defesa · Alcance Elevado',
    description: 'Plataforma elevada com holofote improvisado. Guardas guarnecidos ampliam a vigilância sobre a clareira.',
    cost: { wood: 16, scrap: 6 },
    repairCost: { wood: 4, scrap: 2 },
    maxIntegrity: 110,
    lightRadius: 155,
    rangeTiles: 4.8,
    repairable: true,
    category: 'Defesa',
  },
  {
    kind: 'garden',
    name: 'Horta',
    subtitle: 'Produção · Comida por Ciclo',
    description: 'Canteiros elevados de vegetais resistentes. Gera Comida periodicamente, mais rápido com um Coletor.',
    cost: { wood: 10, water: 4 },
    maxIntegrity: 80,
    lightRadius: 0,
    cycleSeconds: 18,
    category: 'Sobrevivência',
  },
  {
    kind: 'rain_collector',
    name: 'Coletor de Chuva',
    subtitle: 'Produção · Água por Ciclo',
    description: 'Lonas e barris com filtro de carvão que captam água da chuva e orvalho a cada ciclo.',
    cost: { wood: 8, scrap: 6 },
    maxIntegrity: 85,
    lightRadius: 0,
    cycleSeconds: 16,
    category: 'Sobrevivência',
  },
  {
    kind: 'workshop',
    name: 'Oficina',
    subtitle: 'Produção · Munição e Peças',
    description: 'Bancada de ferramentas que converte Madeira + Sucata em Munição e Peças com auxílio de Construtores.',
    cost: { wood: 14, scrap: 10 },
    maxIntegrity: 100,
    lightRadius: 75,
    cycleSeconds: 20,
    category: 'Produção',
  },
  {
    kind: 'infirmary',
    name: 'Enfermaria',
    subtitle: 'Saúde · Trata Ferimentos',
    description: 'Tenda esterilizada onde Médicos tratam ferimentos e infecções usando Remédios do estoque.',
    cost: { wood: 16, scrap: 8, meds: 2 },
    maxIntegrity: 95,
    lightRadius: 95,
    category: 'Saúde',
  },
  {
    kind: 'bunkhouse',
    name: 'Alojamento',
    subtitle: 'Abrigo · +4 População',
    description: 'Dormitório rústico com beliches que amplia o limite de sobreviventes em +4 e acelera o descanso.',
    cost: { wood: 18, scrap: 6 },
    maxIntegrity: 110,
    lightRadius: 85,
    popBonus: 4,
    category: 'Abrigo',
  },
  {
    kind: 'spike_trap',
    name: 'Estacas de Madeira',
    subtitle: 'Armadilha · Perfuração Reparável',
    description: 'Estacas afiadas cravadas no solo que ferem e desaceleram infectados que avançam pela clareira. Reparável.',
    cost: { wood: 6 },
    repairCost: { wood: 2 },
    maxIntegrity: 100,
    lightRadius: 0,
    repairable: true,
    isTrap: true,
    category: 'Armadilha',
  },
  {
    kind: 'scrap_mine',
    name: 'Mina de Sucata',
    subtitle: 'Armadilha · Explosão em Área',
    description: 'Explosivo improvisado que detona ao contato, causando dano pesado em área. Pode ser rearmada após detonar.',
    cost: { wood: 4, scrap: 8 },
    repairCost: { scrap: 4 },
    maxIntegrity: 100,
    lightRadius: 0,
    repairable: true,
    isTrap: true,
    category: 'Armadilha',
  },
];

// ===== CLASSES DE INIMIGOS (INFECTADOS) =====
const RED_MOON_INTERVAL = 5;
const ENEMY_TYPES = {
  wanderer: {
    id: 'wanderer',
    name: 'Errante',
    hp: 55,
    speed: 0.56,
    damage: 8,
    attackRange: 0.7,
    attackCooldown: 1.5,
    color: '#5a6657',
    size: 1.0,
  },
  runner: {
    id: 'runner',
    name: 'Corredor',
    hp: 38,
    speed: 1.32,
    damage: 7,
    attackRange: 0.68,
    attackCooldown: 1.0,
    color: '#7a4542',
    size: 0.92,
  },
  brute: {
    id: 'brute',
    name: 'Bruto',
    hp: 170,
    speed: 0.42,
    damage: 26,
    attackRange: 0.85,
    attackCooldown: 2.1,
    color: '#463f47',
    size: 1.38,
  },
  spitter: {
    id: 'spitter',
    name: 'Cuspidor',
    hp: 52,
    speed: 0.68,
    damage: 11,
    attackRange: 3.4,
    attackCooldown: 2.2,
    color: '#4a6b48',
    size: 1.0,
    ranged: true,
  },
};
const WAVE_DIRECTIONS = [
  { id: 'Norte', label: 'Norte', dCol: -1, dRow: -1 },
  { id: 'Leste', label: 'Leste', dCol: 1, dRow: -1 },
  { id: 'Sul', label: 'Sul', dCol: 1, dRow: 1 },
  { id: 'Oeste', label: 'Oeste', dCol: -1, dRow: 1 },
];

// ===== MAPA REGIONAL PROCEDURAL (EXPEDIÇÕES) =====
const REGIONAL_LOCATIONS = [
  {
    id: 'supermarket',
    name: 'Supermercado Abandonado',
    distanceHours: 4,
    threat: 'Baixa',
    threatLevel: 1,
    possibleLoot: ['Comida', 'Água', 'Madeira'],
    baseLoot: { food: 12, water: 10, wood: 6 },
    encounterText:
      'As prateleiras do fundo ainda guardam enlatados intactos, mas um grupo de Errantes ronda o corredor principal entre carrinhos tombados.',
  },
  {
    id: 'police_station',
    name: 'Delegacia Saqueada',
    distanceHours: 6,
    threat: 'Média',
    threatLevel: 2,
    possibleLoot: ['Munição', 'Sucata', 'Remédios'],
    baseLoot: { ammo: 12, scrap: 10, meds: 2 },
    encounterText:
      'O depósito de evidências está trancado por dentro. Corredores reagiram ao som metálico da grade externa e se aproximam pelo saguão.',
  },
  {
    id: 'hospital',
    name: 'Hospital Regional',
    distanceHours: 8,
    threat: 'Alta',
    threatLevel: 3,
    possibleLoot: ['Remédios', 'Água', 'Comida'],
    baseLoot: { meds: 6, water: 10, food: 6 },
    encounterText:
      'A ala farmacêutica está tomada por escuridão e cheiro de ácido. Cuspidores foram avistados no corredor superior bloqueando o acesso aos armários.',
  },
  {
    id: 'military_convoy',
    name: 'Comboio Militar',
    distanceHours: 10,
    threat: 'Extrema',
    threatLevel: 4,
    possibleLoot: ['Munição', 'Sucata', 'Remédios'],
    baseLoot: { ammo: 20, scrap: 16, meds: 3 },
    encounterText:
      'Caminhões blindados tombados na rodovia cercados por Brutos e Corredores. Caixas táticas intactas brilham dentro da carroceria aberta.',
  },
  {
    id: 'power_plant',
    name: 'Usina Desativada',
    distanceHours: 12,
    threat: 'Alta',
    threatLevel: 3,
    possibleLoot: ['Sucata', 'Madeira', 'Peças'],
    baseLoot: { scrap: 22, wood: 14, parts: 5 },
    encounterText:
      'O galpão de turbinas tem cabos de cobre e chapas intactas, mas o eco das passarelas de ferro atrai infectados de todo o pátio.',
  },
];
const TACTICAL_APPROACHES = [
  {
    id: 'stealth',
    name: 'Entrar furtivamente',
    desc: 'Silencioso. Favorece Arco Composto, Koda e Coletores; economiza munição.',
  },
  {
    id: 'assault',
    name: 'Forçar passagem',
    desc: 'Agressivo. Favorece Rifle de Caça, Guardas e Colete; gasta munição para saque máximo.',
  },
  {
    id: 'ambush',
    name: 'Armar emboscada',
    desc: 'Tático. Favorece Guardas, Construtores e Koda; limpa ameaças com risco moderado.',
  },
  {
    id: 'retreat',
    name: 'Recuar',
    desc: 'Seguro. Evita ferimentos e retorna com uma coleta mínima da entrada.',
  },
];

// ===== EVENTOS NARRATIVOS NA BASE =====
const BASE_EVENTS = [
  {
    id: 'refugees_gate',
    title: 'Refugiados no Portão',
    text: 'Um sobrevivente ferido e exausto bate à barricada pedindo abrigo antes do anoitecer. Ele jura saber trabalhar pesado se o grupo o acolher.',
    choices: [
      {
        id: 'accept',
        label: 'Acolher na colônia',
        hint: '+1 Sobrevivente (requer vaga), -4 Comida, +6% Moral',
      },
      {
        id: 'give_supplies',
        label: 'Dar suprimentos e dispensar',
        hint: '-4 Comida, -3 Água · +4% Moral',
      },
      {
        id: 'refuse',
        label: 'Recusar e fechar o portão',
        hint: 'Sem custo de recursos · -8% Moral',
      },
    ],
  },
  {
    id: 'nomad_trader',
    title: 'Comerciante Nômade',
    text: 'Uma viajante solitária aproxima-se com bandeira branca. Ela oferece sementes raras de alto rendimento e conservas em troca de antibióticos.',
    choices: [
      {
        id: 'trade_meds',
        label: 'Trocar 2 Remédios pelas sementes',
        hint: '-2 Remédios · +12 Comida e bônus permanente nas Hortas',
      },
      {
        id: 'trade_scrap',
        label: 'Negociar com 10 Sucata',
        hint: '-10 Sucata · +7 Comida',
      },
      {
        id: 'decline',
        label: 'Dispensar a comerciante',
        hint: 'Mantém os estoques intactos',
      },
    ],
  },
  {
    id: 'workshop_fire',
    title: 'Princípio de Incêndio',
    text: 'Uma fagulha atingiu trapos com óleo perto do estoque de madeira. A fumaça negra já sobe pela clareira e o fogo ameaça se espalhar.',
    choices: [
      {
        id: 'use_water',
        label: 'Apagar com reserva de Água',
        hint: '-8 Água · Salva todo o estoque sem feridos',
      },
      {
        id: 'fight_manual',
        label: 'Abafar com terra e braço',
        hint: '-6 Madeira · 1 sobrevivente sofre queimadura (-18 Saúde)',
      },
      {
        id: 'isolate',
        label: 'Isolar e deixar queimar a pilha',
        hint: '-12 Madeira, -6 Sucata · Sem feridos',
      },
    ],
  },
  {
    id: 'radio_distress',
    title: 'Sinal de Rádio na Mata',
    text: 'O rádio da Casa na Árvore capta um grupo encurralado a poucos quilômetros pedindo remédios e comida em troca da localização de um esconderijo tático.',
    choices: [
      {
        id: 'help_radio',
        label: 'Enviar pacote de socorro',
        hint: '-4 Comida, -1 Remédio · +10 Munição, +8 Sucata',
      },
      {
        id: 'ignore_radio',
        label: 'Manter silêncio de rádio',
        hint: 'Economiza suprimentos · -5% Moral',
      },
    ],
  },
];

// ===== EQUIPAMENTOS INDIVIDUAIS (OFICINA) =====
const EQUIPMENT_CATALOG = [
  {
    id: 'compound_bow',
    slot: 'weapon',
    slotLabel: 'Arma',
    name: 'Arco Composto',
    cost: { wood: 8, scrap: 4 },
    effect: 'Silencioso · Não consome munição de fogo · +25% defesa',
    shortBonus: 'Silencioso (0 munição)',
  },
  {
    id: 'hunting_rifle',
    slot: 'weapon',
    slotLabel: 'Arma',
    name: 'Rifle de Caça',
    cost: { wood: 6, scrap: 10, ammo: 4 },
    effect: 'Alto poder de fogo (+55% defesa) · Usa munição',
    shortBonus: '+55% poder de fogo',
  },
  {
    id: 'improvised_vest',
    slot: 'armor',
    slotLabel: 'Proteção',
    name: 'Colete Improvisado',
    cost: { scrap: 8, wood: 4 },
    effect: 'Reduz em 50% dano de ferimentos e acidentes de trabalho',
    shortBonus: '-50% dano/acidentes',
  },
  {
    id: 'tactical_pack',
    slot: 'pack',
    slotLabel: 'Mochila',
    name: 'Mochila Tática',
    cost: { wood: 6, scrap: 6 },
    effect: 'Dobra a capacidade de carga nas viagens ao Depósito (2x)',
    shortBonus: '2x capacidade carga',
  },
];

// ===== ÁRVORE TECNOLÓGICA (PESQUISA) =====
const TECH_TREE = [
  // Ramo Defesa
  {
    id: 'metal_walls',
    branch: 'Defesa',
    name: 'Muralhas de Metal',
    description: 'Reforça chapas metálicas em Muralhas e Portões (+50% integridade máx. e menor desgaste).',
    cost: { scrap: 12, wood: 8 },
    researchSeconds: 26,
    requires: null,
  },
  {
    id: 'floodlights',
    branch: 'Defesa',
    name: 'Holofotes',
    description: 'Amplia em +40% o raio de iluminação noturna e alcance de Torres de Vigia e Barricadas.',
    cost: { scrap: 14, wood: 6 },
    researchSeconds: 30,
    requires: 'metal_walls',
  },
  {
    id: 'traps',
    branch: 'Defesa',
    name: 'Armadilhas',
    description: 'Estacas ocultas e laços ao redor da clareira reduzem o desgaste noturno das defesas em 45%.',
    cost: { wood: 14, scrap: 10 },
    researchSeconds: 32,
    requires: 'floodlights',
  },

  // Ramo Sobrevivência
  {
    id: 'hydroponics',
    branch: 'Sobrevivência',
    name: 'Estufa Hidropônica',
    description: 'Irrigação controlada aumenta em +50% a produção de Comida em todas as Hortas.',
    cost: { wood: 12, water: 8, scrap: 6 },
    researchSeconds: 28,
    requires: null,
  },
  {
    id: 'water_purifier',
    branch: 'Sobrevivência',
    name: 'Purificador de Água',
    description: 'Filtros de carvão ativado aumentam em +50% a captação de Água e evitam infecções.',
    cost: { scrap: 12, wood: 8 },
    researchSeconds: 30,
    requires: 'hydroponics',
  },

  // Ramo Armamento
  {
    id: 'ap_ammo',
    branch: 'Armamento',
    name: 'Munição Perfurante',
    description: 'A Oficina produz +2 Munição extra por ciclo e potencializa sobreviventes com Rifle.',
    cost: { scrap: 14, ammo: 4 },
    researchSeconds: 28,
    requires: null,
  },
  {
    id: 'auto_turrets',
    branch: 'Armamento',
    name: 'Torres Automáticas',
    description: 'Mecanismos de disparo elevam o alcance das Torres de Vigia em +1.5 tiles mesmo sem guarda.',
    cost: { scrap: 18, wood: 10, ammo: 6 },
    researchSeconds: 36,
    requires: 'ap_ammo',
  },
];

// ===== LIVRO DE LEIS DA COLÔNIA (ESTILO FROSTPUNK) =====
const LAW_COOLDOWN_DAYS = 3;
const COLONY_LAWS = [
  {
    id: 'strict_rationing',
    name: 'Racionamento Severo',
    pro: 'Reduz em 30% o avanço da fome e o consumo de comida.',
    con: 'Derruba permanentemente o moral diário em -10%.',
  },
  {
    id: 'double_shifts',
    name: 'Turnos Dobrados',
    pro: 'Aumenta produção das estruturas e velocidade de pesquisa em +40%.',
    con: 'Acelera exaustão (+35% gasto de energia) e gera risco real de acidentes.',
  },
  {
    id: 'strict_quarantine',
    name: 'Quarentena Rígida',
    pro: 'Impede surtos de infecção e acelera recuperação médica em +35%.',
    con: 'Gera revolta nos familiares (-8% moral permanente).',
  },
  {
    id: 'mandatory_patrol',
    name: 'Patrulha Obrigatória',
    pro: 'Reduz o desgaste noturno das defesas em 40% e reforça a vigia.',
    con: 'Aumenta cansaço geral à noite (-6% moral permanente).',
  },
  {
    id: 'community_kitchen',
    name: 'Cozinha Comunitária',
    pro: 'Refeições quentes elevam o moral em +10% e restauram energia.',
    con: 'Aumenta o consumo de comida nas refeições em +25%.',
  },
  {
    id: 'pragmatic_triage',
    name: 'Triagem Pragmática',
    pro: '50% de chance de economizar Remédios durante tratamentos na Enfermaria.',
    con: 'Causa forte desconforto ético no grupo (-12% moral permanente).',
  },
];


  // ===== src/iso.js =====

/**
 * Converte coordenadas da grade (col, row) em coordenadas de mundo 2D isométricas
 * (centro do losango do tile).
 */
function gridToWorld(col, row) {
  return {
    x: (col - row) * (TILE_WIDTH * 0.5),
    y: (col + row) * (TILE_HEIGHT * 0.5),
  };
}

/**
 * Converte coordenadas de mundo isométrico para coordenadas fracionárias da grade.
 */
function worldToGrid(worldX, worldY) {
  const halfW = TILE_WIDTH * 0.5;
  const halfH = TILE_HEIGHT * 0.5;
  const col = (worldX / halfW + worldY / halfH) * 0.5;
  const row = (worldY / halfH - worldX / halfW) * 0.5;
  return { col, row };
}

/**
 * Converte coordenadas de tela (CSS pixels) em coordenadas de mundo usando o estado da câmera.
 */
function screenToWorld(screenX, screenY, camera, viewportW, viewportH) {
  return {
    x: (screenX - viewportW * 0.5) / camera.zoom + camera.x,
    y: (screenY - viewportH * 0.5) / camera.zoom + camera.y,
  };
}

/**
 * Converte coordenadas de mundo em coordenadas de tela (CSS pixels).
 */
function worldToScreen(worldX, worldY, camera, viewportW, viewportH) {
  return {
    x: (worldX - camera.x) * camera.zoom + viewportW * 0.5,
    y: (worldY - camera.y) * camera.zoom + viewportH * 0.5,
  };
}


  // ===== src/audio.js =====
/**
 * Motor de áudio 100% sintetizado via Web Audio API (zero arquivos externos).
 * Suporta volumes independentes para Efeitos (SFX) e Ambiente (vento noturno).
 */
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.sfxGain = null;
    this.ambientGain = null;
    this.windGain = null;
    this.windFilter = null;
    this.noiseBuffer = null;
    this.unlocked = false;

    this.sfxVolume = 0.65;
    this.ambientVolume = 0.45;
  }

  unlock() {
    if (this.unlocked) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }

    const AudioCtx =
      typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!AudioCtx) return;

    try {
      this.ctx = new AudioCtx();
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxVolume;
      this.sfxGain.connect(this.ctx.destination);

      this.ambientGain = this.ctx.createGain();
      this.ambientGain.gain.value = this.ambientVolume;
      this.ambientGain.connect(this.ctx.destination);

      // Cria buffer de ruído branco reutilizável (2s)
      const length = this.ctx.sampleRate * 2;
      this.noiseBuffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      this._startAmbientWind();
      this.unlocked = true;
    } catch {
      // Silencioso se o navegador bloquear ou não suportar Web Audio
    }
  }

  _startAmbientWind() {
    if (!this.ctx || !this.noiseBuffer) return;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 240;
    filter.Q.value = 1.8;

    const gain = this.ctx.createGain();
    gain.gain.value = 0.04;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ambientGain);
    src.start();

    this.windFilter = filter;
    this.windGain = gain;
  }

  setSfxVolume(v) {
    this.sfxVolume = Math.max(0, Math.min(1, v));
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(this.sfxVolume, this.ctx.currentTime, 0.04);
    }
  }

  setAmbientVolume(v) {
    this.ambientVolume = Math.max(0, Math.min(1, v));
    if (this.ambientGain && this.ctx) {
      this.ambientGain.gain.setTargetAtTime(this.ambientVolume, this.ctx.currentTime, 0.06);
    }
  }

  /**
   * Modula suavemente o vento ambiente conforme a escuridão noturna (0 = dia, 1 = noite)
   */
  updateAmbient(nightFactor, elapsed) {
    if (!this.ctx || !this.windGain || !this.windFilter) return;
    const now = this.ctx.currentTime;
    const gust = 0.7 + Math.sin(elapsed * 0.45) * 0.3;
    const targetLevel = (0.025 + nightFactor * 0.11) * gust;
    const targetFreq = 190 + nightFactor * 140 + Math.sin(elapsed * 0.32) * 55;

    this.windGain.gain.setTargetAtTime(targetLevel, now, 0.2);
    this.windFilter.frequency.setTargetAtTime(targetFreq, now, 0.25);
  }

  playUiClick() {
    if (!this.ctx || !this.sfxGain || this.sfxVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.032);
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  playBuildHammer() {
    if (!this.ctx || !this.sfxGain || this.sfxVolume <= 0.01) return;
    const now = this.ctx.currentTime;

    // Duas batidas rápidas de martelo na madeira
    for (const offset of [0, 0.13]) {
      const t = now + offset;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(195 - offset * 120, t);
      osc.frequency.exponentialRampToValueAtTime(65, t + 0.08);
      g.gain.setValueAtTime(0.28, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.095);

      if (this.noiseBuffer) {
        const n = this.ctx.createBufferSource();
        n.buffer = this.noiseBuffer;
        const f = this.ctx.createBiquadFilter();
        f.type = 'bandpass';
        f.frequency.value = 950;
        const ng = this.ctx.createGain();
        ng.gain.setValueAtTime(0.16, t);
        ng.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
        n.connect(f);
        f.connect(ng);
        ng.connect(this.sfxGain);
        n.start(t);
        n.stop(t + 0.06);
      }
    }
  }

  playRifleShot() {
    if (!this.ctx || !this.sfxGain || this.sfxVolume <= 0.01 || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    const n = this.ctx.createBufferSource();
    n.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(1400, now);
    f.frequency.exponentialRampToValueAtTime(320, now + 0.14);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.26, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    n.connect(f);
    f.connect(g);
    g.connect(this.sfxGain);
    n.start(now);
    n.stop(now + 0.16);
  }

  playBowShot() {
    if (!this.ctx || !this.sfxGain || this.sfxVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(380, now);
    osc.frequency.exponentialRampToValueAtTime(145, now + 0.09);
    g.gain.setValueAtTime(0.12, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  playHordeGrowl() {
    if (!this.ctx || !this.sfxGain || this.sfxVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(78, now);
    osc.frequency.linearRampToValueAtTime(52, now + 0.85);

    lfo.frequency.value = 18;
    lfoGain.gain.value = 14;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    filter.type = 'lowpass';
    filter.frequency.value = 260;

    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.22, now + 0.18);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.9);

    osc.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);

    osc.start(now);
    lfo.start(now);
    osc.stop(now + 0.92);
    lfo.stop(now + 0.92);
  }

  playExplosion() {
    if (!this.ctx || !this.sfxGain || this.sfxVolume <= 0.01 || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const n = this.ctx.createBufferSource();
    n.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(420, now);
    f.frequency.exponentialRampToValueAtTime(75, now + 0.42);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.35, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    n.connect(f);
    f.connect(g);
    g.connect(this.sfxGain);
    n.start(now);
    n.stop(now + 0.46);
  }
}


  // ===== src/save.js =====
const SLOT_PREFIX = 'ultimo_refugio_save_slot_';
const ACTIVE_SLOT_KEY = 'ultimo_refugio_active_slot';
const SAVE_VERSION = 1;
const SAVE_SLOTS = [1, 2, 3];

function hasStorage() {
  try {
    return typeof localStorage !== 'undefined' && localStorage !== null;
  } catch {
    return false;
  }
}
function getActiveSaveSlot() {
  if (!hasStorage()) return 1;
  const v = Number(localStorage.getItem(ACTIVE_SLOT_KEY));
  return SAVE_SLOTS.includes(v) ? v : 1;
}
function setActiveSaveSlot(slot) {
  if (!hasStorage() || !SAVE_SLOTS.includes(slot)) return;
  localStorage.setItem(ACTIVE_SLOT_KEY, String(slot));
}
function serializeGameState(world, state) {
  return {
    v: SAVE_VERSION,
    savedAt: new Date().toISOString(),
    difficulty: state.difficulty || 'survivor',
    day: state.day,
    dayFraction: state.dayFraction,
    resources: { ...state.resources },
    equipmentStock: { ...state.equipmentStock },
    unlockedTechs: [...state.unlockedTechs],
    activeResearch: state.activeResearch ? { ...state.activeResearch } : null,
    activeLaws: [...state.activeLaws],
    nextLawDay: state.nextLawDay,
    lastWaveDay: state.lastWaveDay,
    lastAutoSaveDay: state.lastAutoSaveDay || 0,
    nextWaveDirs: state.nextWaveDirs ? state.nextWaveDirs.map((d) => ({ ...d })) : [],
    regionalMap: state.regionalMap
      ? state.regionalMap.map((l) => ({ ...l, baseLoot: { ...l.baseLoot } }))
      : [],
    expedition: state.expedition
      ? {
          ...state.expedition,
          survivorIds: [...state.expedition.survivorIds],
          pendingLoot: { ...(state.expedition.pendingLoot || {}) },
        }
      : null,
    baseEventCount: state.baseEventCount || 0,
    nextBaseEventAt: state.nextBaseEventAt || 2.0,
    eventMoraleOffset: state.eventMoraleOffset || 0,
    rareSeedsBonus: Boolean(state.rareSeedsBonus),
    structures: world.structures.map((s) => ({
      ...s,
      repairCost: s.repairCost ? { ...s.repairCost } : null,
    })),
    survivors: world.survivors.map((u) => ({
      ...u,
      carrying: u.carrying ? { ...u.carrying } : null,
      equipment: u.equipment ? { ...u.equipment } : { weapon: null, armor: null, pack: null },
    })),
    dog: world.dog ? { ...world.dog, alertDir: world.dog.alertDir ? { ...world.dog.alertDir } : null } : null,
    enemies: world.enemies ? world.enemies.map((e) => ({ ...e })) : [],
  };
}
function applyLoadedSave(world, state, data) {
  if (!data || typeof data !== 'object' || !data.resources || !Array.isArray(data.structures)) {
    return false;
  }

  state.difficulty = data.difficulty || 'survivor';
  state.day = Number(data.day) || 1;
  state.dayFraction = typeof data.dayFraction === 'number' ? data.dayFraction : 0.34;
  state.resources = { ...state.resources, ...data.resources };
  state.equipmentStock = { ...state.equipmentStock, ...(data.equipmentStock || {}) };
  state.unlockedTechs = Array.isArray(data.unlockedTechs) ? [...data.unlockedTechs] : [];
  state.activeResearch = data.activeResearch ? { ...data.activeResearch } : null;
  state.activeLaws = Array.isArray(data.activeLaws) ? [...data.activeLaws] : [];
  state.nextLawDay = Number(data.nextLawDay) || 1;
  state.lastWaveDay = Number(data.lastWaveDay) || 0;
  state.lastAutoSaveDay = Number(data.lastAutoSaveDay) || state.day;
  if (Array.isArray(data.nextWaveDirs) && data.nextWaveDirs.length > 0) {
    state.nextWaveDirs = data.nextWaveDirs.map((d) => ({ ...d }));
  }
  if (Array.isArray(data.regionalMap) && data.regionalMap.length > 0) {
    state.regionalMap = data.regionalMap.map((l) => ({
      ...l,
      baseLoot: { ...(l.baseLoot || {}) },
    }));
  }
  state.expedition = data.expedition ? { ...data.expedition } : null;
  state.activeBaseEvent = null;
  state.baseEventCount = Number(data.baseEventCount) || 0;
  state.nextBaseEventAt = Number(data.nextBaseEventAt) || state.day + 1.2;
  state.eventMoraleOffset = Number(data.eventMoraleOffset) || 0;
  state.rareSeedsBonus = Boolean(data.rareSeedsBonus);

  // Limpa marcações antigas de estrutura nos tiles
  for (let r = 0; r < world.size; r++) {
    for (let c = 0; c < world.size; c++) {
      world.tiles[r][c].structureId = null;
    }
  }

  world.structures = data.structures.map((s) => ({
    ...s,
    repairCost: s.repairCost ? { ...s.repairCost } : null,
  }));

  for (const s of world.structures) {
    const w = s.width || 1;
    const h = s.height || 1;
    for (let r = s.row; r < s.row + h; r++) {
      for (let c = s.col; c < s.col + w; c++) {
        if (world.tiles[r] && world.tiles[r][c]) {
          world.tiles[r][c].structureId = s.id;
          world.tiles[r][c].trees = [];
          world.tiles[r][c].props = [];
          world.tiles[r][c].fog = 0;
        }
      }
    }
  }

  if (Array.isArray(data.survivors) && data.survivors.length > 0) {
    world.survivors = data.survivors.map((u) => ({
      ...u,
      carrying: u.carrying ? { ...u.carrying } : null,
      equipment: u.equipment ? { ...u.equipment } : { weapon: null, armor: null, pack: null },
    }));
  }

  if (data.dog && world.dog) {
    Object.assign(world.dog, data.dog);
  }

  world.enemies = Array.isArray(data.enemies) ? data.enemies.map((e) => ({ ...e })) : [];
  world.projectiles = [];
  world.explosions = [];
  world.dustBursts = [];
  world.floatingTexts = [];
  return true;
}
function saveToSlot(slot, world, state) {
  if (!hasStorage() || !SAVE_SLOTS.includes(slot)) return false;
  try {
    const payload = serializeGameState(world, state);
    localStorage.setItem(`${SLOT_PREFIX}${slot}`, JSON.stringify(payload));
    setActiveSaveSlot(slot);
    return true;
  } catch {
    return false;
  }
}
function loadFromSlot(slot, world, state) {
  if (!hasStorage() || !SAVE_SLOTS.includes(slot)) return false;
  try {
    const raw = localStorage.getItem(`${SLOT_PREFIX}${slot}`);
    if (!raw) return false;
    const data = JSON.parse(raw);
    const ok = applyLoadedSave(world, state, data);
    if (ok) setActiveSaveSlot(slot);
    return ok;
  } catch {
    return false;
  }
}
function getSlotSummaries() {
  return SAVE_SLOTS.map((slot) => {
    if (!hasStorage()) return { slot, empty: true };
    try {
      const raw = localStorage.getItem(`${SLOT_PREFIX}${slot}`);
      if (!raw) return { slot, empty: true };
      const data = JSON.parse(raw);
      return {
        slot,
        empty: false,
        day: data.day || 1,
        population: data.resources ? data.resources.population : 6,
        maxPopulation: data.resources ? data.resources.maxPopulation : 10,
        savedAt: data.savedAt || '',
      };
    } catch {
      return { slot, empty: true };
    }
  });
}
function exportSaveJson(world, state) {
  return JSON.stringify(serializeGameState(world, state), null, 2);
}
function importSaveJson(rawJson, world, state) {
  try {
    const data = JSON.parse(rawJson);
    return applyLoadedSave(world, state, data);
  } catch {
    return false;
  }
}


  // ===== src/mapGen.js =====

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
function generateWorld(seed = 2049) {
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


  // ===== src/simulation.js =====


let enemyIdSeq = 1;
let recruitSeq = 7;
function generateRegionalMap(seed = 2049) {
  return REGIONAL_LOCATIONS.map((loc, idx) => {
    const jitter = ((seed + idx * 17) % 3) - 1; // -1, 0 ou +1 hora
    return {
      ...loc,
      distanceHours: Math.max(3, loc.distanceHours + jitter),
      looted: false,
      baseLoot: { ...loc.baseLoot },
    };
  });
}
function startExpedition(world, state, locationId, survivorIds, includeDog) {
  if (state.expedition) return false;
  const loc = state.regionalMap.find((l) => l.id === locationId);
  if (!loc || loc.looted) return false;

  const validIds = survivorIds
    .slice(0, 4)
    .filter((id) => world.survivors.some((u) => u.id === id && !u.onExpedition));
  if (validIds.length === 0) return false;

  for (const id of validIds) {
    const u = world.survivors.find((s) => s.id === id);
    if (u) {
      u.onExpedition = true;
      u.activity = `Em expedição: ${loc.name}`;
    }
  }

  const takeDog = Boolean(includeDog && world.dog && !world.dog.onExpedition);
  if (takeDog) {
    world.dog.onExpedition = true;
    world.dog.activity = `Acompanhando expedição: ${loc.name}`;
  }

  // Converte horas de viagem em segundos de simulação (proporcional ao DAY_DURATION_SECONDS)
  const durationSeconds = Math.max(14, Math.round((loc.distanceHours / 24) * DAY_DURATION_SECONDS));

  state.expedition = {
    locationId: loc.id,
    locationName: loc.name,
    survivorIds: validIds,
    includeDog: takeDog,
    phase: 'outbound', // 'outbound' -> 'encounter' -> 'returning'
    progress: 0,
    durationSeconds,
    encounterText: loc.encounterText,
    pendingLoot: {},
    outcomeSummary: '',
  };

  const hq = world.structures[0];
  if (state.sound) state.sound.playHordeGrowl();
  spawnFloatingText(world, hq.col + 0.5, hq.row + 0.5, `Expedição enviada: ${loc.name}`, '#e8c47a');
  return true;
}
function resolveExpeditionEncounter(world, state, approachId) {
  const exp = state.expedition;
  if (!exp || exp.phase !== 'encounter') return null;

  const loc = state.regionalMap.find((l) => l.id === exp.locationId);
  if (!loc) return null;

  const squad = exp.survivorIds
    .map((id) => world.survivors.find((u) => u.id === id))
    .filter(Boolean);

  const hasDog = exp.includeDog;
  const bows = squad.filter((u) => u.equipment && u.equipment.weapon === 'compound_bow').length;
  const rifles = squad.filter((u) => u.equipment && u.equipment.weapon === 'hunting_rifle').length;
  const packs = squad.filter((u) => u.equipment && u.equipment.pack === 'tactical_pack').length;
  const guards = squad.filter((u) => u.profession === 'Guarda').length;
  const builders = squad.filter((u) => u.profession === 'Construtor').length;
  const collectors = squad.filter((u) => u.profession === 'Coletor' || u.profession === 'Médico').length;

  const packBonus = 1 + packs * 0.35;
  let score = squad.length * 14;
  let lootMult = 1.0;
  let baseRisk = loc.threatLevel * 18;
  let ammoUsed = 0;

  if (approachId === 'retreat') {
    lootMult = 0.3;
    baseRisk = 0;
  } else if (approachId === 'stealth') {
    score += bows * 25 + (hasDog ? 22 : 0) + collectors * 12;
    lootMult = 0.95;
    baseRisk = Math.max(4, loc.threatLevel * 16 - score * 0.35);
  } else if (approachId === 'assault') {
    const ammoAvail = Math.min(4, state.resources.ammo || 0);
    ammoUsed = ammoAvail;
    state.resources.ammo = Math.max(0, state.resources.ammo - ammoUsed);
    score += rifles * 30 + guards * 18 + ammoUsed * 6 + (hasTech(state, 'ap_ammo') ? 14 : 0);
    lootMult = 1.25;
    baseRisk = Math.max(8, loc.threatLevel * 22 - score * 0.3);
  } else if (approachId === 'ambush') {
    score += (guards + builders) * 16 + (hasDog ? 18 : 0) + (bows + rifles) * 14;
    lootMult = 1.08;
    baseRisk = Math.max(5, loc.threatLevel * 18 - score * 0.34);
  }

  // Calcula saque proporcional à abordagem e Mochilas Táticas
  const loot = {};
  for (const [k, v] of Object.entries(loc.baseLoot)) {
    loot[k] = Math.max(1, Math.round(v * lootMult * packBonus));
  }

  // Eventual ferimento (mitigado por Colete Improvisado)
  let injuredName = null;
  let damageTaken = 0;
  if (baseRisk > 12 && squad.length > 0) {
    const victim = squad[0];
    const hasVest = victim.equipment && victim.equipment.armor === 'improvised_vest';
    damageTaken = Math.max(5, Math.round((baseRisk * 0.65) * (hasVest ? 0.5 : 1.0)));
    victim.health = Math.max(20, victim.health - damageTaken);
    victim.condition = 'Ferido em expedição';
    injuredName = victim.name;
  }

  exp.pendingLoot = loot;
  exp.phase = 'returning';
  exp.progress = 0.52;

  const lootSummary = Object.entries(loot)
    .map(([k, v]) => `+${v} ${k}`)
    .join(', ');
  const summaryParts = [
    approachId === 'retreat'
      ? 'O esquadrão recuou em segurança com coleta rápida.'
      : `Abordagem concluída! Saque garantido (${lootSummary}).`,
  ];
  if (ammoUsed > 0) summaryParts.push(`Munição gasta: -${ammoUsed}.`);
  if (injuredName) summaryParts.push(`${injuredName} sofreu ferimentos (-${damageTaken} Saúde).`);
  exp.outcomeSummary = summaryParts.join(' ');

  return { loot, ammoUsed, injuredName, damageTaken, summary: exp.outcomeSummary };
}
function resolveBaseEventChoice(world, state, choiceId) {
  const ev = state.activeBaseEvent;
  if (!ev) return null;

  const res = state.resources;
  const hq = world.structures[0];
  let resultMsg = '';

  if (ev.id === 'refugees_gate') {
    if (choiceId === 'accept') {
      if (res.population < res.maxPopulation) {
        res.food = Math.max(0, res.food - 4);
        res.population += 1;
        state.eventMoraleOffset = (state.eventMoraleOffset || 0) + 6;
        const names = ['Lucas Ferreira', 'Sônia Alves', 'Diego Martins', 'Renata Lima'];
        const newName = names[(recruitSeq - 7) % names.length];
        world.survivors.push({
          id: `surv-${recruitSeq++}`,
          name: newName,
          profession: 'Coletor',
          isGuard: false,
          health: 72,
          hunger: 55,
          energy: 65,
          condition: 'Recém-chegado',
          mood: 'Estável',
          coatColor: '#586259',
          homeCol: world.center + 1,
          homeRow: world.center + 2,
          col: world.center + 1.2,
          row: world.center + 2.2,
          targetCol: world.center + 1.2,
          targetRow: world.center + 2.2,
          speed: 0.9,
          walkPhase: 0,
          facing: 1,
          aiState: 'idle',
          aiTimer: 1.0,
          workTargetId: null,
          carrying: null,
          onExpedition: false,
          equipment: { weapon: null, armor: null, pack: null },
          bio: 'Refugiado acolhido nos portões. Disposto a ajudar a colônia.',
          activity: 'Integrando-se à base',
        });
        resultMsg = `${newName} juntou-se à colônia! (+6% Moral)`;
      } else {
        resultMsg = 'Sem vagas no Abrigo/Alojamento — refugiado seguiu viagem.';
      }
    } else if (choiceId === 'give_supplies') {
      res.food = Math.max(0, res.food - 4);
      res.water = Math.max(0, res.water - 3);
      state.eventMoraleOffset = (state.eventMoraleOffset || 0) + 4;
      resultMsg = 'Suprimentos entregues (+4% Moral).';
    } else {
      state.eventMoraleOffset = (state.eventMoraleOffset || 0) - 8;
      resultMsg = 'Portão fechado (-8% Moral).';
    }
  } else if (ev.id === 'nomad_trader') {
    if (choiceId === 'trade_meds' && res.meds >= 2) {
      res.meds -= 2;
      res.food += 12;
      state.rareSeedsBonus = true;
      resultMsg = 'Sementes raras adquiridas! (+12 Comida e +1 Comida extra nas Hortas)';
    } else if (choiceId === 'trade_scrap' && res.scrap >= 10) {
      res.scrap -= 10;
      res.food += 7;
      resultMsg = 'Troca concluída (-10 Sucata, +7 Comida).';
    } else {
      resultMsg = 'Comerciante seguiu caminho.';
    }
  } else if (ev.id === 'workshop_fire') {
    if (choiceId === 'use_water' && res.water >= 8) {
      res.water -= 8;
      resultMsg = 'Incêndio controlado rapidamente com água (-8 Água).';
    } else if (choiceId === 'fight_manual') {
      res.wood = Math.max(0, res.wood - 6);
      const u = world.survivors.find((s) => !s.onExpedition) || world.survivors[0];
      if (u) {
        u.health = Math.max(20, u.health - 18);
        u.condition = 'Queimadura';
      }
      resultMsg = `Fogo apagado (-6 Madeira, ${u ? u.name : 'sobrevivente'} ferido).`;
    } else {
      res.wood = Math.max(0, res.wood - 12);
      res.scrap = Math.max(0, res.scrap - 6);
      resultMsg = 'Área isolada (-12 Madeira, -6 Sucata).';
    }
  } else if (ev.id === 'radio_distress') {
    if (choiceId === 'help_radio' && res.food >= 4 && res.meds >= 1) {
      res.food -= 4;
      res.meds -= 1;
      res.ammo += 10;
      res.scrap += 8;
      resultMsg = 'Esconderijo localizado! (+10 Munição, +8 Sucata)';
    } else {
      state.eventMoraleOffset = (state.eventMoraleOffset || 0) - 5;
      resultMsg = 'Silêncio de rádio mantido (-5% Moral).';
    }
  }

  state.activeBaseEvent = null;
  if (resultMsg) {
    spawnFloatingText(world, hq.col + 0.5, hq.row + 0.5, resultMsg, '#f0c478');
  }
  return resultMsg;
}
function isRedMoonDay(day) {
  return day > 0 && day % RED_MOON_INTERVAL === 0;
}
function isRedMoonTomorrow(day) {
  return day > 0 && (day + 1) % RED_MOON_INTERVAL === 0;
}
function chooseWaveDirections(day) {
  if (isRedMoonDay(day)) {
    return WAVE_DIRECTIONS.slice(); // Múltiplas direções na Lua Vermelha
  }
  const idx = (day * 3 + 1) % WAVE_DIRECTIONS.length;
  return [WAVE_DIRECTIONS[idx]];
}
function spawnNightWave(world, state) {
  const redMoon = isRedMoonDay(state.day);
  const dirs = state.nextWaveDirs && state.nextWaveDirs.length > 0
    ? state.nextWaveDirs
    : chooseWaveDirections(state.day);

  const baseCount = Math.min(18, 3 + Math.floor(state.day * 1.4));
  const totalCount = redMoon ? Math.min(28, Math.round(baseCount * 2.1)) : baseCount;

  const hq = world.structures[0];
  if (state.sound) state.sound.playHordeGrowl();
  spawnFloatingText(
    world,
    hq.col + 0.5,
    hq.row + 0.5,
    redMoon ? 'LUA VERMELHA! Horda massiva!' : `Horda surgindo (${dirs[0].label})`,
    redMoon ? '#ff5959' : '#e88b5a'
  );

  for (let i = 0; i < totalCount; i++) {
    const dir = dirs[i % dirs.length];
    const roll = (i * 0.37 + state.day * 0.19) % 1;

    let typeKey = 'wanderer';
    if (redMoon) {
      if (roll < 0.25) typeKey = 'runner';
      else if (roll < 0.45) typeKey = 'brute';
      else if (roll < 0.65) typeKey = 'spitter';
      else typeKey = 'wanderer';
    } else {
      if (state.day >= 3 && roll < 0.18) typeKey = 'brute';
      else if (state.day >= 2 && roll < 0.36) typeKey = 'spitter';
      else if (roll < 0.62) typeKey = 'runner';
      else typeKey = 'wanderer';
    }

    const tpl = ENEMY_TYPES[typeKey];
    const diff = DIFFICULTY_PRESETS[state.difficulty] || DIFFICULTY_PRESETS.survivor;
    const hMult = diff.hordeMult || 1.0;
    const scaledHp = Math.round(tpl.hp * hMult);
    const scaledDmg = Math.max(1, Math.round(tpl.damage * hMult));
    const spread = ((i % 5) - 2) * 0.95;
    const perpCol = -dir.dRow;
    const perpRow = dir.dCol;
    const spawnDist = 7.4 + (i % 3) * 0.65;

    const col = Math.max(1, Math.min(world.size - 2, world.center + dir.dCol * spawnDist + perpCol * spread));
    const row = Math.max(1, Math.min(world.size - 2, world.center + dir.dRow * spawnDist + perpRow * spread));

    world.enemies.push({
      id: `enemy-${enemyIdSeq++}`,
      kind: tpl.id,
      name: tpl.name,
      hp: scaledHp,
      maxHp: scaledHp,
      speed: tpl.speed,
      damage: scaledDmg,
      attackRange: tpl.attackRange,
      attackCooldown: tpl.attackCooldown,
      cooldownTimer: 0.4 + (i % 4) * 0.2,
      ranged: Boolean(tpl.ranged),
      color: tpl.color,
      size: tpl.size,
      col,
      row,
      walkPhase: i * 0.9,
      facing: dir.dCol >= 0 ? -1 : 1,
      slowTimer: 0,
      trapHitCooldown: 0,
    });
  }
}
function getDayPhase(dayFraction) {
  if (dayFraction >= TIME_PHASES.dawnStart && dayFraction < TIME_PHASES.dayStart) {
    return { key: 'dawn', label: 'AMANHECER · PREPARO', isNight: false };
  }
  if (dayFraction >= TIME_PHASES.dayStart && dayFraction < TIME_PHASES.duskStart) {
    return { key: 'day', label: 'DIA · COLETA E OBRAS', isNight: false };
  }
  if (dayFraction >= TIME_PHASES.duskStart && dayFraction < TIME_PHASES.nightStart) {
    return { key: 'dusk', label: 'CREPÚSCULO · RECOLHER', isNight: false };
  }
  return { key: 'night', label: 'NOITE · AMEAÇA', isNight: true };
}
function formatClock(dayFraction) {
  const totalMinutes = Math.floor(dayFraction * 24 * 60) % (24 * 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = (Math.floor(totalMinutes / 5) * 5) % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}
function hasTech(state, techId) {
  return Boolean(state.unlockedTechs && state.unlockedTechs.includes(techId));
}
function hasLaw(state, lawId) {
  return Boolean(state.activeLaws && state.activeLaws.includes(lawId));
}
function spawnDustBurst(world, col, row) {
  const pos = gridToWorld(col, row);
  if (!world.dustBursts) world.dustBursts = [];
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2 + Math.random() * 0.4;
    const spd = 12 + Math.random() * 20;
    world.dustBursts.push({
      x: pos.x + (Math.random() - 0.5) * 14,
      y: pos.y + (Math.random() - 0.5) * 6,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd * 0.5 - 8 - Math.random() * 10,
      size: 3.5 + Math.random() * 4.5,
      life: 0,
      duration: 0.65 + Math.random() * 0.35,
    });
  }
}
function spawnFloatingText(world, col, row, text, color = '#e8c47a') {
  const pos = gridToWorld(col, row);
  world.floatingTexts.push({
    x: pos.x + (Math.random() - 0.5) * 14,
    y: pos.y - 26,
    text,
    color,
    life: 0,
    duration: 2.3,
  });
}
function applyTechEffectToWorld(world, techId) {
  for (const s of world.structures) {
    if (techId === 'metal_walls' && (s.kind === 'wall' || s.kind === 'gate')) {
      s.maxIntegrity = Math.round(s.maxIntegrity * 1.5);
      s.integrity = Math.min(s.maxIntegrity, Math.round(s.integrity * 1.5));
    } else if (techId === 'floodlights' && (s.kind === 'watchtower' || s.kind === 'watchpost')) {
      s.lightRadius = Math.round((s.lightRadius || 90) * 1.4);
      if (s.rangeTiles) s.rangeTiles = Number((s.rangeTiles * 1.25).toFixed(1));
    } else if (techId === 'auto_turrets' && s.kind === 'watchtower') {
      s.rangeTiles = Number(((s.rangeTiles || 4.8) + 1.5).toFixed(1));
    }
  }
}
function computeSurvivorMood(surv, isNight) {
  if (surv.health < 55) return 'Ferido';
  if (surv.hunger > 78) return 'Faminto';
  if (surv.energy < 22) return 'Exausto';
  if (surv.health < 75) return 'Abalado';
  if (surv.hunger > 60 || surv.energy < 40) return 'Cansado';
  if (isNight && surv.profession === 'Guarda') return 'Alerta';
  if (surv.health >= 85 && surv.hunger < 35 && surv.energy >= 65) return 'Determinado';
  return 'Estável';
}

function getStructureAnchor(s) {
  return {
    col: s.col + (s.width - 1) * 0.5,
    row: s.row + (s.height - 1) * 0.5,
  };
}

function getStandSpotNear(world, s, offsetSeed = 0) {
  const anchor = getStructureAnchor(s);
  const ang = offsetSeed * 2.1;
  const radius = s.width > 1 ? 1.55 : 0.85;
  const col = Math.max(1, Math.min(world.size - 2, anchor.col + Math.cos(ang) * radius));
  const row = Math.max(1, Math.min(world.size - 2, anchor.row + Math.sin(ang) * radius));
  return { col, row };
}

function pickForestEdgeSpot(world, idx) {
  for (let attempt = 0; attempt < 20; attempt++) {
    const ang = idx * 1.7 + attempt * 0.85;
    const dist = 5.4 + (attempt % 3) * 0.45;
    const col = world.center + Math.cos(ang) * dist;
    const row = world.center + Math.sin(ang) * dist;
    const ic = Math.round(col);
    const ir = Math.round(row);
    if (ic < 1 || ir < 1 || ic >= world.size - 1 || ir >= world.size - 1) continue;
    const tile = world.tiles[ir][ic];
    if (tile.fog < 0.35 && !tile.structureId && tile.type !== TILE_TYPES.DENSE_FOREST) {
      return { col, row };
    }
  }
  return { col: world.center + 3, row: world.center };
}
function assignSurvivorProfession(surv, newProfession) {
  surv.profession = newProfession;
  surv.isGuard = newProfession === 'Guarda';
  surv.aiState = 'idle';
  surv.aiTimer = 0.2;
  surv.workTargetId = null;
  surv.activity = `Reatribuído para ${newProfession}`;
}
function updateSimulation(world, state, dt) {
  // Atualiza textos flutuantes, projéteis e explosões
  for (let i = world.floatingTexts.length - 1; i >= 0; i--) {
    const ft = world.floatingTexts[i];
    ft.life += dt;
    ft.y -= 14 * dt;
    if (ft.life >= ft.duration) {
      world.floatingTexts.splice(i, 1);
    }
  }

  for (let i = world.explosions.length - 1; i >= 0; i--) {
    const ex = world.explosions[i];
    ex.life += dt;
    if (ex.life >= ex.duration) {
      world.explosions.splice(i, 1);
    }
  }

  if (world.dustBursts) {
    for (let i = world.dustBursts.length - 1; i >= 0; i--) {
      const d = world.dustBursts[i];
      d.life += dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.vx *= 0.92;
      d.vy *= 0.92;
      if (d.life >= d.duration) {
        world.dustBursts.splice(i, 1);
      }
    }
  }

  if (state.speed === 0) return;

  const simDt = dt * state.speed;

  // 1. Avança relógio dia/noite
  state.dayFraction += simDt / DAY_DURATION_SECONDS;
  if (state.dayFraction >= 1) {
    state.dayFraction -= 1;
    state.day += 1;
    state.nextWaveDirs = chooseWaveDirections(state.day);
  }

  if (!state.nextWaveDirs || state.nextWaveDirs.length === 0) {
    state.nextWaveDirs = chooseWaveDirections(state.day);
  }

  const phase = getDayPhase(state.dayFraction);
  const res = state.resources;

  // Disparo automático da onda noturna ao anoitecer
  if (
    state.dayFraction >= TIME_PHASES.nightStart &&
    state.lastWaveDay !== state.day
  ) {
    state.lastWaveDay = state.day;
    spawnNightWave(world, state);
  }

  const hq = world.structures.find((s) => s.kind === 'treehouse');
  const depot = world.structures.find((s) => s.kind === 'depot') || hq;
  const campfire = world.structures.find((s) => s.kind === 'campfire') || hq;
  const bunkhouses = world.structures.filter((s) => s.kind === 'bunkhouse');
  const infirmaries = world.structures.filter((s) => s.kind === 'infirmary');

  // Multiplicadores globais de Leis e Tecnologias
  const lawDoubleShifts = hasLaw(state, 'double_shifts');
  const lawRationing = hasLaw(state, 'strict_rationing');
  const lawQuarantine = hasLaw(state, 'strict_quarantine');
  const lawPatrol = hasLaw(state, 'mandatory_patrol');
  const lawKitchen = hasLaw(state, 'community_kitchen');
  const lawTriage = hasLaw(state, 'pragmatic_triage');

  const prodMult = lawDoubleShifts ? 1.4 : 1.0;

  // 1.5 Avanço da Pesquisa Tecnológica ativa
  if (state.activeResearch) {
    const tech = TECH_TREE.find((t) => t.id === state.activeResearch.id);
    if (tech) {
      const researchers = world.survivors.filter(
        (u) => u.profession === 'Construtor' || u.profession === 'Médico'
      ).length;
      const speedBonus = (1 + researchers * 0.15) * prodMult;
      state.activeResearch.progress += (simDt * speedBonus) / tech.researchSeconds;

      if (state.activeResearch.progress >= 1) {
        if (!state.unlockedTechs.includes(tech.id)) {
          state.unlockedTechs.push(tech.id);
        }
        applyTechEffectToWorld(world, tech.id);
        spawnFloatingText(world, hq.col + 0.5, hq.row + 0.5, `Pesquisa: ${tech.name}`, '#8ad4b0');
        state.activeResearch = null;
      }
    }
  }

  // 2. Ciclo de produção e desgaste das estruturas
  let nightWearMult = 1.0;
  if (hasTech(state, 'metal_walls')) nightWearMult *= 0.72;
  if (hasTech(state, 'traps')) nightWearMult *= 0.55;
  if (lawPatrol) nightWearMult *= 0.6;

  for (const s of world.structures) {
    if (phase.isNight && (s.kind === 'wall' || s.kind === 'gate' || s.kind === 'watchpost')) {
      s.integrity = Math.max(25, s.integrity - simDt * 0.28 * nightWearMult);
    }

    if (s.kind === 'garden' || s.kind === 'rain_collector' || s.kind === 'workshop') {
      const cycle = s.cycleSeconds || 18;
      const hasWorker = world.survivors.some((u) => {
        const anchor = getStructureAnchor(s);
        const near = Math.hypot(u.col - anchor.col, u.row - anchor.row) < 1.8;
        if (!near) return false;
        if (s.kind === 'workshop') return u.profession === 'Construtor';
        return u.profession === 'Coletor';
      });

      const rate = (hasWorker ? 1.55 : 0.7) * prodMult;
      s.progress = (s.progress || 0) + (simDt * rate) / cycle;

      if (s.progress >= 1) {
        s.progress = 0;
        if (s.kind === 'garden') {
          const amount = (hasTech(state, 'hydroponics') ? 5 : 3) + (state.rareSeedsBonus ? 1 : 0);
          res.food += amount;
          spawnFloatingText(world, s.col, s.row, `+${amount} Comida`, '#d8b468');
        } else if (s.kind === 'rain_collector') {
          const amount = hasTech(state, 'water_purifier') ? 5 : 3;
          res.water += amount;
          spawnFloatingText(world, s.col, s.row, `+${amount} Água`, '#74b8d1');
        } else if (s.kind === 'workshop') {
          if (res.wood >= 2 && res.scrap >= 2) {
            const ammoOut = hasTech(state, 'ap_ammo') ? 5 : 3;
            res.wood -= 2;
            res.scrap -= 2;
            res.ammo += ammoOut;
            res.parts = (res.parts || 0) + 1;
            spawnFloatingText(world, s.col, s.row, `+${ammoOut} Munição · +1 Peça`, '#df9b62');
          }
        }
      }
    }
  }

  // 2.5 Progresso de Expedição Regional ativa
  if (state.expedition) {
    const exp = state.expedition;
    if (exp.phase === 'outbound') {
      exp.progress += simDt / exp.durationSeconds;
      if (exp.progress >= 0.5) {
        exp.progress = 0.5;
        exp.phase = 'encounter';
      }
    } else if (exp.phase === 'returning') {
      exp.progress += simDt / exp.durationSeconds;
      if (exp.progress >= 1.0) {
        // Entrega saque na base e retorna sobreviventes + Koda
        for (const [k, v] of Object.entries(exp.pendingLoot || {})) {
          res[k] = (res[k] || 0) + v;
        }
        for (const id of exp.survivorIds) {
          const u = world.survivors.find((s) => s.id === id);
          if (u) {
            u.onExpedition = false;
            u.aiState = 'idle';
            u.aiTimer = 0.6;
            u.activity = 'Retornou da expedição';
          }
        }
        if (exp.includeDog && world.dog) {
          world.dog.onExpedition = false;
          world.dog.activity = 'Retornou com o esquadrão';
        }
        const loc = state.regionalMap && state.regionalMap.find((l) => l.id === exp.locationId);
        if (loc) loc.looted = true;
        spawnFloatingText(world, hq.col + 0.5, hq.row + 0.5, `Expedição retornou: ${exp.locationName}`, '#9ed99c');
        state.expedition = null;
      }
    }
  }

  // 2.6 Disparo periódico de Eventos Narrativos na Base (a cada ~1.2 dias)
  if (!state.activeBaseEvent && (!state.expedition || state.expedition.phase !== 'encounter')) {
    const currentTotalDays = state.day + state.dayFraction;
    if (state.nextBaseEventAt && currentTotalDays >= state.nextBaseEventAt) {
      const idx = (state.baseEventCount || 0) % BASE_EVENTS.length;
      state.activeBaseEvent = BASE_EVENTS[idx];
      state.baseEventCount = (state.baseEventCount || 0) + 1;
      state.nextBaseEventAt = currentTotalDays + 1.25;
    }
  }

  // 3. IA autônoma de cada sobrevivente
  let moraleSum = 0;
  let lawMoraleDelta = state.eventMoraleOffset || 0;
  if (lawRationing) lawMoraleDelta -= 10;
  if (lawQuarantine) lawMoraleDelta -= 8;
  if (lawPatrol) lawMoraleDelta -= 6;
  if (lawKitchen) lawMoraleDelta += 10;
  if (lawTriage) lawMoraleDelta -= 12;

  for (let idx = 0; idx < world.survivors.length; idx++) {
    const surv = world.survivors[idx];
    if (surv.onExpedition) {
      moraleSum += Math.max(10, Math.min(100, 74 + lawMoraleDelta));
      continue;
    }
    surv.isGuard = surv.profession === 'Guarda';

    // Fome (Racionamento Severo reduz avanço em 30%)
    const hungerRate = 0.52 * (lawRationing ? 0.7 : 1.0);
    surv.hunger = Math.min(100, surv.hunger + simDt * hungerRate);

    // Energia (Turnos Dobrados aumenta fadiga em +35%)
    if (surv.aiState === 'sleeping') {
      const restBonus = bunkhouses.length > 0 ? 4.4 : 3.2;
      surv.energy = Math.min(100, surv.energy + simDt * restBonus);
    } else {
      const fatigueMult =
        (lawDoubleShifts && surv.aiState === 'working' ? 1.35 : 1.0) *
        (lawPatrol && phase.isNight ? 1.2 : 1.0);
      surv.energy = Math.max(
        0,
        surv.energy - simDt * (surv.aiState === 'working' ? 0.58 : 0.34) * fatigueMult
      );
    }

    // Risco de acidente sob Turnos Dobrados (mitigado por Colete Improvisado)
    if (lawDoubleShifts && surv.aiState === 'working' && surv.energy < 35) {
      if (Math.random() < simDt * 0.015) {
        const hasVest = surv.equipment && surv.equipment.armor === 'improvised_vest';
        const dmg = hasVest ? 6 : 12;
        surv.health = Math.max(25, surv.health - dmg);
        surv.condition = 'Ferido (Turno)';
        spawnFloatingText(world, surv.col, surv.row, `Acidente -${dmg} Saúde`, '#e07272');
      }
    }

    // Movimento até o destino atual
    const dx = surv.targetCol - surv.col;
    const dy = surv.targetRow - surv.row;
    const dist = Math.hypot(dx, dy);

    if (dist > 0.1) {
      const step = Math.min(dist, surv.speed * simDt);
      surv.col += (dx / dist) * step;
      surv.row += (dy / dist) * step;
      surv.walkPhase += simDt * 8.5;
      surv.facing = dx - dy >= 0 ? 1 : -1;
    } else {
      surv.aiTimer -= simDt;
      if (surv.aiTimer <= 0) {
        _advanceSurvivorAI(world, state, surv, idx, phase, {
          hq,
          depot,
          campfire,
          bunkhouses,
          infirmaries,
          lawRationing,
          lawQuarantine,
          lawKitchen,
          lawTriage,
        });
      }
    }

    surv.mood = computeSurvivorMood(surv, phase.isNight);

    let indivMorale = 76 + lawMoraleDelta;
    indivMorale -= Math.max(0, surv.hunger - 45) * 0.45;
    indivMorale -= Math.max(0, 45 - surv.energy) * 0.35;
    indivMorale -= Math.max(0, 85 - surv.health) * 0.5;
    if (phase.isNight) indivMorale -= 4;
    if (bunkhouses.length > 0) indivMorale += 5;
    moraleSum += Math.max(10, Math.min(100, indivMorale));
  }

  if (world.survivors.length > 0) {
    res.morale = Math.round(moraleSum / world.survivors.length);
  }

  // 4. Combate Ativo: Guardas, Torres Automáticas, Armadilhas, Inimigos, Projéteis e Cão de Guarda
  _updateDefenseCombat(world, state, simDt);
  _updateProjectiles(world, state, simDt);
  _updateEnemies(world, state, simDt, phase);
  _updateGuardDog(world, state, simDt, phase);
}

function _updateDefenseCombat(world, state, simDt) {
  if (world.enemies.length === 0) return;

  const res = state.resources;
  const apBonus = hasTech(state, 'ap_ammo') ? 10 : 0;

  // A) Guardas atirando (ou lutando corpo a corpo se acabar munição)
  for (const surv of world.survivors) {
    if (surv.profession !== 'Guarda' || surv.onExpedition) continue;
    surv.combatCooldown = Math.max(0, (surv.combatCooldown || 0) - simDt);
    if (surv.combatCooldown > 0) continue;

    // Verifica se está próximo de uma Torre de Vigia para ganhar bônus de alcance
    const nearTower = world.structures.find(
      (s) =>
        (s.kind === 'watchtower' || s.kind === 'watchpost') &&
        Math.hypot(surv.col - s.col, surv.row - s.row) < 1.9
    );
    const maxRange = nearTower ? nearTower.rangeTiles || 4.8 : 3.9;

    let closest = null;
    let bestDist = maxRange;
    for (const enemy of world.enemies) {
      if (enemy.hp <= 0) continue;
      const d = Math.hypot(enemy.col - surv.col, enemy.row - surv.row);
      if (d < bestDist) {
        bestDist = d;
        closest = enemy;
      }
    }
    if (!closest) continue;

    const weapon = surv.equipment ? surv.equipment.weapon : null;

    if (weapon === 'compound_bow') {
      // Arco Composto: silencioso, 0 munição
      surv.combatCooldown = 1.25;
      surv.facing = closest.col - surv.col >= 0 ? 1 : -1;
      surv.activity = 'Disparando Arco Composto';
      if (state.sound) state.sound.playBowShot();
      world.projectiles.push({
        kind: 'arrow',
        fromCol: surv.col,
        fromRow: surv.row,
        toCol: closest.col,
        toRow: closest.row,
        targetId: closest.id,
        damage: 24,
        progress: 0,
        speed: 4.5,
      });
    } else if (res.ammo > 0) {
      // Disparo com munição do estoque
      res.ammo = Math.max(0, res.ammo - 1);
      surv.combatCooldown = weapon === 'hunting_rifle' ? 1.35 : 1.15;
      surv.facing = closest.col - surv.col >= 0 ? 1 : -1;
      surv.activity = nearTower ? 'Atirando da Torre de Vigia' : 'Disparando contra infectados';
      if (state.sound) state.sound.playRifleShot();
      const dmg = (weapon === 'hunting_rifle' ? 42 : 28) + apBonus;
      world.projectiles.push({
        kind: 'bullet',
        fromCol: surv.col,
        fromRow: surv.row,
        toCol: closest.col,
        toRow: closest.row,
        targetId: closest.id,
        damage: dmg,
        progress: 0,
        speed: 7.5,
      });
    } else {
      // Sem munição: combate corpo a corpo
      surv.activity = 'Combate corpo a corpo (sem munição)';
      if (bestDist <= 1.05) {
        surv.combatCooldown = 1.0;
        closest.hp -= 16;
        spawnFloatingText(world, closest.col, closest.row, '-16 Corpo a corpo', '#d6cfc2');
      } else {
        surv.targetCol = closest.col;
        surv.targetRow = closest.row;
      }
    }
  }

  // B) Torres Automáticas (se tecnologia desbloqueada)
  if (hasTech(state, 'auto_turrets') && res.ammo > 0) {
    for (const s of world.structures) {
      if (s.kind !== 'watchtower') continue;
      s.turretCooldown = Math.max(0, (s.turretCooldown || 0) - simDt);
      if (s.turretCooldown > 0) continue;

      const range = s.rangeTiles || 6.0;
      const target = world.enemies.find(
        (e) => e.hp > 0 && Math.hypot(e.col - s.col, e.row - s.row) <= range
      );
      if (!target) continue;

      res.ammo = Math.max(0, res.ammo - 1);
      s.turretCooldown = 1.3;
      world.projectiles.push({
        kind: 'bullet',
        fromCol: s.col,
        fromRow: s.row,
        toCol: target.col,
        toRow: target.row,
        targetId: target.id,
        damage: 26 + apBonus,
        progress: 0,
        speed: 8.0,
      });
    }
  }
}

function _updateProjectiles(world, state, simDt) {
  for (let i = world.projectiles.length - 1; i >= 0; i--) {
    const p = world.projectiles[i];
    p.progress += simDt * p.speed;

    if (p.progress >= 1) {
      if (p.kind === 'acid') {
        // Projétil do Cuspidor atingindo guarda/sobrevivente
        const surv = world.survivors.find((u) => u.id === p.targetId);
        if (surv) {
          const hasVest = surv.equipment && surv.equipment.armor === 'improvised_vest';
          const dmg = hasVest ? Math.round(p.damage * 0.5) : p.damage;
          surv.health = Math.max(15, surv.health - dmg);
          surv.condition = 'Ácido (Ferido)';
          spawnFloatingText(world, surv.col, surv.row, `-${dmg} Ácido`, '#8be06c');
        }
      } else {
        const enemy = world.enemies.find((e) => e.id === p.targetId);
        if (enemy && enemy.hp > 0) {
          enemy.hp -= p.damage;
          if (enemy.hp <= 0) {
            spawnFloatingText(world, enemy.col, enemy.row, `${enemy.name} abatido`, '#e8c47a');
          } else {
            spawnFloatingText(world, enemy.col, enemy.row, `-${p.damage}`, '#f0d28c');
          }
        }
      }
      world.projectiles.splice(i, 1);
    }
  }
}

function _pickEnemyTarget(world, enemy) {
  const structures = world.structures.filter((s) => s.integrity > 0 && !s.isTrap && s.kind !== 'campfire');
  const hq = world.structures[0];

  if (enemy.kind === 'spitter') {
    // Cuspidores priorizam Guardas (especialmente nas torres)
    const guards = world.survivors.filter((u) => u.profession === 'Guarda');
    const pool = guards.length > 0 ? guards : world.survivors;
    let best = null;
    let bestD = Infinity;
    for (const u of pool) {
      const d = Math.hypot(u.col - enemy.col, u.row - enemy.row);
      if (d < bestD) {
        bestD = d;
        best = { type: 'survivor', entity: u, col: u.col, row: u.row, dist: d };
      }
    }
    if (best) return best;
  }

  if (enemy.kind === 'brute') {
    // Brutos priorizam Portões Reforçados e Muralhas
    const gatesOrWalls = structures.filter(
      (s) => s.kind === 'gate' || s.kind === 'wall' || s.kind === 'watchpost'
    );
    if (gatesOrWalls.length > 0) {
      let best = null;
      let bestD = Infinity;
      for (const s of gatesOrWalls) {
        const d = Math.hypot(s.col - enemy.col, s.row - enemy.row);
        const weight = s.kind === 'gate' ? d * 0.72 : d;
        if (weight < bestD) {
          bestD = weight;
          best = { type: 'structure', entity: s, col: s.col, row: s.row, dist: d };
        }
      }
      if (best) return best;
    }
  }

  if (enemy.kind === 'runner') {
    // Corredores tentam flanquear muralhas danificadas ou alcançar sobreviventes
    const damagedWall = structures
      .filter((s) => (s.kind === 'wall' || s.kind === 'gate') && s.integrity < s.maxIntegrity * 0.8)
      .sort(
        (a, b) =>
          Math.hypot(a.col - enemy.col, a.row - enemy.row) -
          Math.hypot(b.col - enemy.col, b.row - enemy.row)
      )[0];
    if (damagedWall) {
      const d = Math.hypot(damagedWall.col - enemy.col, damagedWall.row - enemy.row);
      return { type: 'structure', entity: damagedWall, col: damagedWall.col, row: damagedWall.row, dist: d };
    }
  }

  // Padrão (Errantes e fallback): estrutura mais próxima no caminho até o Abrigo Central
  let best = {
    type: 'structure',
    entity: hq,
    col: hq.col + 0.5,
    row: hq.row + 0.5,
    dist: Math.hypot(hq.col + 0.5 - enemy.col, hq.row + 0.5 - enemy.row),
  };

  for (const s of structures) {
    const ax = s.col + (s.width - 1) * 0.5;
    const ay = s.row + (s.height - 1) * 0.5;
    const d = Math.hypot(ax - enemy.col, ay - enemy.row);
    if (d < best.dist) {
      best = { type: 'structure', entity: s, col: ax, row: ay, dist: d };
    }
  }
  return best;
}

function _findBlockingDefense(world, curCol, curRow, nextCol, nextRow) {
  const isSolid = (s) =>
    s.integrity > 0 && (s.kind === 'wall' || s.kind === 'gate' || s.kind === 'watchpost');

  // 1. Colisão direta (raio 0.78 bloqueia inclusive o ponto médio diagonal 0.707 entre duas muralhas)
  for (const s of world.structures) {
    if (!isSolid(s)) continue;
    if (Math.hypot(nextCol - s.col, nextRow - s.row) < 0.78) {
      return s;
    }
  }

  // 2. Bloqueio explícito de quina diagonal entre duas muralhas ortogonais adjacentes
  const c0 = Math.round(curCol);
  const r0 = Math.round(curRow);
  const c1 = Math.round(nextCol);
  const r1 = Math.round(nextRow);
  if (c0 !== c1 && r0 !== r1) {
    const cornerA = world.structures.find((s) => isSolid(s) && s.col === c1 && s.row === r0);
    const cornerB = world.structures.find((s) => isSolid(s) && s.col === c0 && s.row === r1);
    if (cornerA && cornerB) {
      return cornerA;
    }
  }

  return null;
}

function _updateEnemies(world, state, simDt, phase) {
  const traps = world.structures.filter((s) => s.isTrap && s.integrity > 0);

  for (let i = world.enemies.length - 1; i >= 0; i--) {
    const enemy = world.enemies[i];
    if (enemy.hp <= 0) {
      world.enemies.splice(i, 1);
      continue;
    }

    // Ao amanhecer pleno, infectados enfraquecem e recuam
    if (!phase.isNight && state.dayFraction >= TIME_PHASES.dayStart + 0.04) {
      enemy.hp -= simDt * 18;
    }

    enemy.slowTimer = Math.max(0, enemy.slowTimer - simDt);
    enemy.trapHitCooldown = Math.max(0, enemy.trapHitCooldown - simDt);
    enemy.cooldownTimer = Math.max(0, enemy.cooldownTimer - simDt);

    // Verifica armadilhas externas (Estacas de Madeira e Minas de Sucata)
    for (const trap of traps) {
      if (trap.integrity <= 0) continue;
      const dTrap = Math.hypot(enemy.col - trap.col, enemy.row - trap.row);

      if (trap.kind === 'spike_trap' && dTrap < 0.72 && enemy.trapHitCooldown <= 0) {
        enemy.hp -= 28;
        enemy.slowTimer = 2.2;
        enemy.trapHitCooldown = 1.6;
        trap.integrity = Math.max(0, trap.integrity - 25);
        spawnFloatingText(world, enemy.col, enemy.row, '-28 Estacas', '#d6995c');
      } else if (trap.kind === 'scrap_mine' && dTrap < 0.85) {
        // Detona mina de sucata em área!
        trap.integrity = 0;
        if (state.sound) state.sound.playExplosion();
        const pos = gridToWorld(trap.col, trap.row);
        world.explosions.push({ x: pos.x, y: pos.y, radius: 52, life: 0, duration: 0.55 });
        spawnFloatingText(world, trap.col, trap.row, 'BOOM! Mina detonada', '#ff9b4a');

        for (const other of world.enemies) {
          if (Math.hypot(other.col - trap.col, other.row - trap.row) <= 1.8) {
            other.hp -= 85;
          }
        }
      }
    }

    if (enemy.hp <= 0) {
      world.enemies.splice(i, 1);
      continue;
    }

    const target = _pickEnemyTarget(world, enemy);
    if (!target) continue;

    if (target.dist <= enemy.attackRange) {
      if (enemy.cooldownTimer <= 0) {
        enemy.cooldownTimer = enemy.attackCooldown;
        if (enemy.ranged && target.type === 'survivor') {
          world.projectiles.push({
            kind: 'acid',
            fromCol: enemy.col,
            fromRow: enemy.row,
            toCol: target.col,
            toRow: target.row,
            targetId: target.entity.id,
            damage: enemy.damage,
            progress: 0,
            speed: 3.2,
          });
        } else if (target.type === 'structure') {
          const s = target.entity;
          const mult = enemy.kind === 'brute' && (s.kind === 'gate' || s.kind === 'wall') ? 1.4 : 1.0;
          const dmg = Math.round(enemy.damage * mult);
          const minFloor = s.kind === 'treehouse' ? 10 : 0;
          s.integrity = Math.max(minFloor, s.integrity - dmg);
          spawnFloatingText(world, target.col, target.row, `-${dmg}`, '#e06666');
        } else if (target.type === 'survivor') {
          const u = target.entity;
          const hasVest = u.equipment && u.equipment.armor === 'improvised_vest';
          const dmg = hasVest ? Math.round(enemy.damage * 0.5) : enemy.damage;
          u.health = Math.max(15, u.health - dmg);
          u.condition = 'Ferido em combate';
          spawnFloatingText(world, u.col, u.row, `-${dmg} Saúde`, '#e06666');
        }
      }
    } else {
      const moveSpeed = enemy.speed * (enemy.slowTimer > 0 ? 0.45 : 1.0);
      const dx = target.col - enemy.col;
      const dy = target.row - enemy.row;
      const step = Math.min(target.dist, moveSpeed * simDt);
      const nextCol = enemy.col + (dx / target.dist) * step;
      const nextRow = enemy.row + (dy / target.dist) * step;

      // Impede atravessar muralhas/portões intactos ou quinas diagonais: colide e ataca a barreira
      const blocker = _findBlockingDefense(world, enemy.col, enemy.row, nextCol, nextRow);
      if (blocker) {
        if (enemy.cooldownTimer <= 0) {
          enemy.cooldownTimer = enemy.attackCooldown;
          const mult = enemy.kind === 'brute' && (blocker.kind === 'gate' || blocker.kind === 'wall') ? 1.4 : 1.0;
          const dmg = Math.round(enemy.damage * mult);
          blocker.integrity = Math.max(0, blocker.integrity - dmg);
          spawnFloatingText(world, blocker.col, blocker.row, `-${dmg}`, '#e06666');
        }
      } else {
        enemy.col = nextCol;
        enemy.row = nextRow;
        enemy.walkPhase += simDt * (enemy.kind === 'runner' ? 13 : 7.5);
        enemy.facing = dx - dy >= 0 ? 1 : -1;
      }
    }
  }
}

function _updateGuardDog(world, state, simDt, phase) {
  const dog = world.dog;
  if (!dog || dog.onExpedition) return;

  dog.barkTimer = Math.max(0, dog.barkTimer - simDt);
  dog.attackCooldown = Math.max(0, dog.attackCooldown - simDt);

  const primaryDir = state.nextWaveDirs && state.nextWaveDirs[0] ? state.nextWaveDirs[0] : WAVE_DIRECTIONS[0];
  const shouldAlert = state.dayFraction >= 0.56 || phase.isNight || world.enemies.length > 0;
  dog.alertActive = shouldAlert;
  dog.alertDir = primaryDir;

  // Se houver inimigo perto na clareira, o cão intercepta e morde
  let closeEnemy = null;
  let bestD = 4.6;
  for (const e of world.enemies) {
    if (e.hp <= 0) continue;
    const d = Math.hypot(e.col - dog.col, e.row - dog.row);
    if (d < bestD) {
      bestD = d;
      closeEnemy = e;
    }
  }

  if (closeEnemy) {
    dog.targetCol = closeEnemy.col;
    dog.targetRow = closeEnemy.row;
    dog.activity = `Interceptando ${closeEnemy.name}!`;
    if (bestD < 0.85 && dog.attackCooldown <= 0) {
      dog.attackCooldown = 1.1;
      closeEnemy.hp -= 14;
      spawnFloatingText(world, closeEnemy.col, closeEnemy.row, '-14 Mordida', '#e5b96f');
    }
  } else if (shouldAlert) {
    // Posiciona-se na borda da direção da próxima horda e late periodicamente
    const alertCol = world.center + primaryDir.dCol * 4.4;
    const alertRow = world.center + primaryDir.dRow * 4.4;
    dog.targetCol = alertCol;
    dog.targetRow = alertRow;
    dog.activity = `Alertando: horda virá do ${primaryDir.label}`;

    if (Math.hypot(dog.col - alertCol, dog.row - alertRow) < 0.9 && dog.barkTimer <= 0) {
      dog.barkTimer = 6.5;
      spawnFloatingText(world, dog.col, dog.row, `AU! AU! (${primaryDir.label})`, '#f2b866');
    }
  } else {
    // Patrulha normal pelo perímetro da clareira durante o dia
    dog.waitTimer -= simDt;
    if (dog.waitTimer <= 0 && Math.hypot(dog.targetCol - dog.col, dog.targetRow - dog.row) < 0.3) {
      dog.waitTimer = 2.0;
      const ang = (state.dayFraction * 18 + Math.random() * 1.4) % (Math.PI * 2);
      dog.targetCol = world.center + Math.cos(ang) * 4.2;
      dog.targetRow = world.center + Math.sin(ang) * 4.2;
      dog.activity = 'Patrulhando o perímetro da clareira';
    }
  }

  const dx = dog.targetCol - dog.col;
  const dy = dog.targetRow - dog.row;
  const dist = Math.hypot(dx, dy);
  if (dist > 0.12) {
    const step = Math.min(dist, dog.speed * simDt);
    dog.col += (dx / dist) * step;
    dog.row += (dy / dist) * step;
    dog.walkPhase += simDt * 12;
    dog.facing = dx - dy >= 0 ? 1 : -1;
  }
}

function _advanceSurvivorAI(world, state, surv, idx, phase, refs) {
  const res = state.resources;
  const {
    hq,
    depot,
    campfire,
    bunkhouses,
    infirmaries,
    lawRationing,
    lawQuarantine,
    lawKitchen,
    lawTriage,
  } = refs;

  const packMult = surv.equipment && surv.equipment.pack === 'tactical_pack' ? 2 : 1;

  // 1. Chegada: entregar recurso no Depósito
  if (surv.aiState === 'hauling' && surv.carrying) {
    const { resource, amount, label, color } = surv.carrying;
    res[resource] = (res[resource] || 0) + amount;
    spawnFloatingText(world, surv.col, surv.row, `+${amount} ${label}`, color);
    surv.carrying = null;
    surv.aiState = 'idle';
    surv.aiTimer = 1.2;
    surv.activity = 'Guardando suprimentos no depósito';
    return;
  }

  // 2. Chegada: comer / beber
  if (surv.aiState === 'seeking_food') {
    if (res.food > 0) {
      const skipFood = lawRationing && Math.random() < 0.3;
      if (!skipFood) res.food -= 1;
      if (lawKitchen && res.food > 0 && Math.random() < 0.25) res.food -= 1;
      if (res.water > 0) res.water -= 1;

      surv.hunger = Math.max(6, surv.hunger - (lawRationing ? 48 : 58));
      if (lawKitchen) surv.energy = Math.min(100, surv.energy + 12);
      spawnFloatingText(world, surv.col, surv.row, 'Alimentado', '#b8cf91');
    }
    surv.aiState = 'idle';
    surv.aiTimer = 2.0;
    surv.activity = 'Comendo junto à fogueira';
    return;
  }

  // 3. Chegada: tratamento na Enfermaria
  if (surv.aiState === 'seeking_heal') {
    if (res.meds > 0 && infirmaries.length > 0) {
      const saveMed = lawTriage && Math.random() < 0.5;
      if (!saveMed) res.meds -= 1;
      const healAmount = lawQuarantine ? 46 : 34;
      surv.health = Math.min(100, surv.health + healAmount);
      surv.condition = surv.health >= 85 ? 'Saudável' : 'Recuperando';
      spawnFloatingText(world, surv.col, surv.row, `+${healAmount} Saúde`, '#8fd19e');
    }
    surv.aiState = 'idle';
    surv.aiTimer = 2.5;
    surv.activity = 'Em recuperação na Enfermaria';
    return;
  }

  // 4. Chegada: dormindo
  if (surv.aiState === 'sleeping') {
    if (surv.energy >= 86 && (!phase.isNight || surv.profession === 'Guarda')) {
      surv.aiState = 'idle';
      surv.aiTimer = 0.8;
      surv.activity = 'Despertando para o turno';
    } else {
      surv.aiTimer = 2.4;
      surv.activity = bunkhouses.length > 0 ? 'Dormindo no Alojamento' : 'Descansando no Abrigo';
    }
    return;
  }

  // 5. Chegada: concluiu ciclo de trabalho
  if (surv.aiState === 'working') {
    if (surv.profession === 'Coletor') {
      const carryFood = Math.random() < 0.35;
      surv.carrying = carryFood
        ? { resource: 'food', amount: 2 * packMult, label: 'Comida', color: '#d8b468' }
        : { resource: 'wood', amount: 2 * packMult, label: 'Madeira', color: '#c99b68' };
      const spot = getStandSpotNear(world, depot, idx);
      surv.targetCol = spot.col;
      surv.targetRow = spot.row;
      surv.aiState = 'hauling';
      surv.aiTimer = 1.0;
      surv.activity = `Levando ${surv.carrying.amount} ${surv.carrying.label} ao Depósito`;
      return;
    }

    if (surv.profession === 'Construtor') {
      const damaged = world.structures.find(
        (s) => s.id === surv.workTargetId && s.integrity < s.maxIntegrity
      );
      if (damaged) {
        damaged.integrity = Math.min(damaged.maxIntegrity, damaged.integrity + 12);
        spawnFloatingText(world, damaged.col, damaged.row, 'Manutenção +12%', '#9ec48e');
      } else {
        surv.carrying = {
          resource: 'scrap',
          amount: 1 * packMult,
          label: 'Sucata',
          color: '#aeb8be',
        };
        const spot = getStandSpotNear(world, depot, idx);
        surv.targetCol = spot.col;
        surv.targetRow = spot.row;
        surv.aiState = 'hauling';
        surv.aiTimer = 1.0;
        surv.activity = `Levando ${surv.carrying.amount} Sucata ao Depósito`;
        return;
      }
    }

    if (surv.profession === 'Médico' && infirmaries.length > 0) {
      const injured = world.survivors.find((u) => u.health < 78);
      if (injured && res.meds > 0) {
        const saveMed = lawTriage && Math.random() < 0.5;
        if (!saveMed) res.meds -= 1;
        const healAmount = lawQuarantine ? 38 : 28;
        injured.health = Math.min(100, injured.health + healAmount);
        injured.condition = injured.health >= 85 ? 'Saudável' : 'Recuperando';
        spawnFloatingText(world, injured.col, injured.row, `Curado (+${healAmount})`, '#8fd19e');
      }
    }

    surv.aiState = 'idle';
    surv.aiTimer = 1.5;
    return;
  }

  // ===== DECISÃO DE PRÓXIMA TAREFA =====
  if (surv.health < 74 && infirmaries.length > 0 && res.meds > 0) {
    const inf = infirmaries[0];
    const spot = getStandSpotNear(world, inf, idx);
    surv.targetCol = spot.col;
    surv.targetRow = spot.row;
    surv.aiState = 'seeking_heal';
    surv.aiTimer = 3.2;
    surv.activity = 'Indo se tratar na Enfermaria';
    return;
  }

  if (surv.hunger > 64 && res.food > 0) {
    const spot = getStandSpotNear(world, campfire, idx);
    surv.targetCol = spot.col;
    surv.targetRow = spot.row;
    surv.aiState = 'seeking_food';
    surv.aiTimer = 2.6;
    surv.activity = 'Indo comer junto à fogueira';
    return;
  }

  if (surv.energy < 28 || (phase.isNight && surv.profession !== 'Guarda' && surv.energy < 78)) {
    const shelter = bunkhouses.length > 0 ? bunkhouses[idx % bunkhouses.length] : hq;
    const spot = getStandSpotNear(world, shelter, idx);
    surv.targetCol = spot.col;
    surv.targetRow = spot.row;
    surv.aiState = 'sleeping';
    surv.aiTimer = 3.5;
    surv.activity = bunkhouses.length > 0 ? 'Indo dormir no Alojamento' : 'Recolhendo-se ao Abrigo';
    return;
  }

  if (surv.profession === 'Guarda') {
    const towers = world.structures.filter(
      (s) => s.kind === 'watchtower' || s.kind === 'watchpost' || s.kind === 'gate'
    );
    if (towers.length > 0) {
      const post = towers[idx % towers.length];
      const spot = getStandSpotNear(world, post, idx);
      surv.targetCol = spot.col;
      surv.targetRow = spot.row;
      surv.workTargetId = post.id;
      surv.aiState = 'working';
      surv.aiTimer = 5.5;
      const weaponTag =
        surv.equipment && surv.equipment.weapon === 'compound_bow'
          ? ' (Arco)'
          : surv.equipment && surv.equipment.weapon === 'hunting_rifle'
            ? ' (Rifle)'
            : '';
      surv.activity = `Guarnecendo ${post.name}${weaponTag}`;
      return;
    }
  } else if (surv.profession === 'Médico') {
    const target = infirmaries[0] || hq;
    const spot = getStandSpotNear(world, target, idx);
    surv.targetCol = spot.col;
    surv.targetRow = spot.row;
    surv.workTargetId = target.id;
    surv.aiState = 'working';
    surv.aiTimer = 5.0;
    surv.activity =
      infirmaries.length > 0 ? 'Atendendo na Enfermaria' : 'Organizando suprimentos médicos';
    return;
  } else if (surv.profession === 'Construtor') {
    const workshop = world.structures.find((s) => s.kind === 'workshop');
    const damaged = world.structures.find((s) => s.repairable && s.integrity < s.maxIntegrity - 8);
    const target = damaged || workshop || depot;
    const spot = getStandSpotNear(world, target, idx);
    surv.targetCol = spot.col;
    surv.targetRow = spot.row;
    surv.workTargetId = target.id;
    surv.aiState = 'working';
    surv.aiTimer = 4.6;
    surv.activity = damaged
      ? `Reparando ${damaged.name}`
      : workshop
        ? 'Trabalhando na Oficina'
        : 'Reforçando estruturas da base';
    return;
  } else if (surv.profession === 'Coletor') {
    const prodSites = world.structures.filter(
      (s) => s.kind === 'garden' || s.kind === 'rain_collector'
    );
    if (prodSites.length > 0 && Math.random() < 0.65) {
      const site = prodSites[idx % prodSites.length];
      const spot = getStandSpotNear(world, site, idx);
      surv.targetCol = spot.col;
      surv.targetRow = spot.row;
      surv.workTargetId = site.id;
      surv.aiState = 'working';
      surv.aiTimer = 4.2;
      surv.activity =
        site.kind === 'garden' ? 'Cultivando a Horta' : 'Verificando Coletor de Chuva';
      return;
    }
    const edgeSpot = pickForestEdgeSpot(world, idx + Math.floor(state.dayFraction * 20));
    surv.targetCol = edgeSpot.col;
    surv.targetRow = edgeSpot.row;
    surv.workTargetId = null;
    surv.aiState = 'working';
    surv.aiTimer = 4.5;
    surv.activity = 'Coletando madeira na borda da mata';
    return;
  }

  const spot = getStandSpotNear(world, campfire, idx);
  surv.targetCol = spot.col;
  surv.targetRow = spot.row;
  surv.aiState = 'idle';
  surv.aiTimer = 3.0;
  surv.activity = 'Aguardando ordens na clareira';
}


  // ===== src/camera.js =====
class TouchCamera {
  constructor(
    canvas,
    {
      onTap,
      onFirstInteraction,
      isBuildDragMode,
      onBuildDragStart,
      onBuildDragMove,
      onBuildDragEnd,
    } = {}
  ) {
    this.canvas = canvas;
    this.onTap = onTap;
    this.onFirstInteraction = onFirstInteraction;
    this.isBuildDragMode = isBuildDragMode || (() => false);
    this.onBuildDragStart = onBuildDragStart || null;
    this.onBuildDragMove = onBuildDragMove || null;
    this.onBuildDragEnd = onBuildDragEnd || null;
    this.hasInteracted = false;
    this.isBuildDragging = false;

    const centerWorld = gridToWorld(MAP_SIZE * 0.5, MAP_SIZE * 0.5);
    this.x = centerWorld.x;
    this.y = centerWorld.y - 12;

    const isTabletOrDesktop = window.innerWidth >= 720;
    this.zoom = isTabletOrDesktop
      ? CAMERA_LIMITS.defaultZoomTablet
      : CAMERA_LIMITS.defaultZoomMobile;

    // Inércia para arrasto suave com 1 dedo
    this.vx = 0;
    this.vy = 0;

    // Animação suave de centralização
    this.targetX = null;
    this.targetY = null;
    this.targetZoom = null;

    // Limites do mundo (aproximação confortável do losango do mapa)
    this.bounds = {
      minX: -MAP_SIZE * TILE_WIDTH * 0.42,
      maxX: MAP_SIZE * TILE_WIDTH * 0.42,
      minY: TILE_HEIGHT * 1.5,
      maxY: MAP_SIZE * TILE_HEIGHT - TILE_HEIGHT * 1.5,
    };

    // Controle de ponteiros ativos (touch & mouse via Pointer Events)
    this.pointers = new Map();
    this.primaryStart = null;
    this.isDragging = false;
    this.wasPinching = false;
    this.lastPinchDist = 0;
    this.lastPinchMid = null;

    this._bindEvents();
  }

  _notifyInteraction() {
    if (!this.hasInteracted) {
      this.hasInteracted = true;
      if (this.onFirstInteraction) this.onFirstInteraction();
    }
  }

  _bindEvents() {
    const el = this.canvas;

    el.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      el.setPointerCapture(e.pointerId);
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      // Cancela qualquer animação automática e inércia
      this.targetX = null;
      this.targetY = null;
      this.targetZoom = null;
      this.vx = 0;
      this.vy = 0;

      if (this.pointers.size === 1) {
        this.wasPinching = false;
        this.isDragging = false;
        this.isBuildDragging = false;
        this.primaryStart = {
          id: e.pointerId,
          x: e.clientX,
          y: e.clientY,
          lastX: e.clientX,
          lastY: e.clientY,
          time: performance.now(),
        };

        if (this.isBuildDragMode() && this.onBuildDragStart) {
          this.isBuildDragging = true;
          const rect = el.getBoundingClientRect();
          this.onBuildDragStart(e.clientX - rect.left, e.clientY - rect.top);
        }
      } else if (this.pointers.size === 2) {
        if (this.isBuildDragging) {
          this.isBuildDragging = false;
          if (this.onBuildDragEnd) this.onBuildDragEnd(true);
        }
        this.wasPinching = true;
        this.isDragging = false;
        const pts = Array.from(this.pointers.values());
        this.lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        this.lastPinchMid = {
          x: (pts[0].x + pts[1].x) * 0.5,
          y: (pts[0].y + pts[1].y) * 0.5,
        };
      }
    });

    el.addEventListener('pointermove', (e) => {
      if (!this.pointers.has(e.pointerId)) return;
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (this.pointers.size === 1 && !this.wasPinching && this.primaryStart) {
        if (this.isBuildDragging && this.onBuildDragMove) {
          this._notifyInteraction();
          const rect = el.getBoundingClientRect();
          this.onBuildDragMove(e.clientX - rect.left, e.clientY - rect.top);
          this.primaryStart.lastX = e.clientX;
          this.primaryStart.lastY = e.clientY;
          return;
        }

        const dx = e.clientX - this.primaryStart.lastX;
        const dy = e.clientY - this.primaryStart.lastY;
        const totalDist = Math.hypot(
          e.clientX - this.primaryStart.x,
          e.clientY - this.primaryStart.y
        );

        if (totalDist > 7) {
          this.isDragging = true;
          this.canvas.classList.add('dragging');
          this._notifyInteraction();
        }

        if (this.isDragging) {
          this.x -= dx / this.zoom;
          this.y -= dy / this.zoom;
          // Suaviza velocidade de inércia
          this.vx = this.vx * 0.45 + (-dx / this.zoom) * 0.55;
          this.vy = this.vy * 0.45 + (-dy / this.zoom) * 0.55;
          this._clamp();
        }

        this.primaryStart.lastX = e.clientX;
        this.primaryStart.lastY = e.clientY;
      } else if (this.pointers.size === 2) {
        this._notifyInteraction();
        const pts = Array.from(this.pointers.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        const mid = {
          x: (pts[0].x + pts[1].x) * 0.5,
          y: (pts[0].y + pts[1].y) * 0.5,
        };

        if (this.lastPinchDist > 8 && this.lastPinchMid) {
          const rect = el.getBoundingClientRect();
          const midScreenX = mid.x - rect.left;
          const midScreenY = mid.y - rect.top;

          // Ponto do mundo sob o ponto médio antes do zoom
          const worldBefore = screenToWorld(midScreenX, midScreenY, this, rect.width, rect.height);

          const scaleFactor = dist / this.lastPinchDist;
          this.zoom = this._clampZoom(this.zoom * scaleFactor);

          // Mantém o ponto do mundo sob o ponto médio dos dedos + aplica pan do ponto médio
          const panDx = (mid.x - this.lastPinchMid.x) / this.zoom;
          const panDy = (mid.y - this.lastPinchMid.y) / this.zoom;

          this.x = worldBefore.x - (midScreenX - rect.width * 0.5) / this.zoom - panDx;
          this.y = worldBefore.y - (midScreenY - rect.height * 0.5) / this.zoom - panDy;
          this._clamp();
        }

        this.lastPinchDist = dist;
        this.lastPinchMid = mid;
      }
    });

    const handlePointerEnd = (e) => {
      if (!this.pointers.has(e.pointerId)) return;
      this.pointers.delete(e.pointerId);

      if (this.pointers.size === 0) {
        this.canvas.classList.remove('dragging');

        if (this.isBuildDragging) {
          this.isBuildDragging = false;
          if (this.onBuildDragEnd) this.onBuildDragEnd(false);
          this.primaryStart = null;
          this.isDragging = false;
          this.lastPinchDist = 0;
          this.lastPinchMid = null;
          return;
        }

        // Verifica se foi um toque simples (tap)
        if (!this.wasPinching && !this.isDragging && this.primaryStart) {
          const elapsed = performance.now() - this.primaryStart.time;
          const dist = Math.hypot(
            e.clientX - this.primaryStart.x,
            e.clientY - this.primaryStart.y
          );
          if (elapsed < 380 && dist < 12 && this.onTap) {
            this._notifyInteraction();
            const rect = el.getBoundingClientRect();
            this.onTap(e.clientX - rect.left, e.clientY - rect.top);
          }
        }

        this.primaryStart = null;
        this.isDragging = false;
        this.lastPinchDist = 0;
        this.lastPinchMid = null;
      } else if (this.pointers.size === 1) {
        // Voltou de pinça para 1 dedo: reseta referência para evitar salto
        const [remainingId, pos] = this.pointers.entries().next().value;
        this.primaryStart = {
          id: remainingId,
          x: pos.x,
          y: pos.y,
          lastX: pos.x,
          lastY: pos.y,
          time: performance.now(),
        };
        this.lastPinchDist = 0;
        this.lastPinchMid = null;
      }
    };

    el.addEventListener('pointerup', handlePointerEnd);
    el.addEventListener('pointercancel', handlePointerEnd);

    // Zoom suave com scroll do mouse (para desktop / trackpad)
    el.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        this._notifyInteraction();
        this.targetZoom = null;
        this.targetX = null;
        this.targetY = null;

        const rect = el.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;
        const worldBefore = screenToWorld(mouseX, mouseY, this, rect.width, rect.height);

        const zoomFactor = Math.exp(-e.deltaY * 0.0014);
        this.zoom = this._clampZoom(this.zoom * zoomFactor);

        this.x = worldBefore.x - (mouseX - rect.width * 0.5) / this.zoom;
        this.y = worldBefore.y - (mouseY - rect.height * 0.5) / this.zoom;
        this._clamp();
      },
      { passive: false }
    );
  }

  _clampZoom(z) {
    return Math.min(CAMERA_LIMITS.maxZoom, Math.max(CAMERA_LIMITS.minZoom, z));
  }

  _clamp() {
    this.x = Math.min(this.bounds.maxX, Math.max(this.bounds.minX, this.x));
    this.y = Math.min(this.bounds.maxY, Math.max(this.bounds.minY, this.y));
  }

  focusOn(worldX, worldY, zoom = null) {
    this.vx = 0;
    this.vy = 0;
    this.targetX = worldX;
    this.targetY = worldY;
    this.targetZoom = zoom !== null ? this._clampZoom(zoom) : null;
  }

  update(dt) {
    if (this.targetX !== null && this.targetY !== null) {
      const t = 1 - Math.exp(-8 * dt);
      this.x += (this.targetX - this.x) * t;
      this.y += (this.targetY - this.y) * t;
      if (this.targetZoom !== null) {
        this.zoom += (this.targetZoom - this.zoom) * t;
      }
      if (
        Math.hypot(this.targetX - this.x, this.targetY - this.y) < 0.8 &&
        (this.targetZoom === null || Math.abs(this.targetZoom - this.zoom) < 0.005)
      ) {
        this.targetX = null;
        this.targetY = null;
        this.targetZoom = null;
      }
      this._clamp();
      return;
    }

    // Aplica inércia apenas quando nenhum dedo está tocando a tela
    if (this.pointers.size === 0 && (Math.abs(this.vx) > 0.05 || Math.abs(this.vy) > 0.05)) {
      this.x += this.vx;
      this.y += this.vy;
      const decay = Math.pow(0.88, dt * 60);
      this.vx *= decay;
      this.vy *= decay;
      this._clamp();
    }
  }
}


  // ===== src/renderer.js =====


function lerp(a, b, t) {
  return a + (b - a) * t;
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function adjustRgb(r, g, b, delta) {
  return `rgb(${clamp(Math.round(r + delta), 0, 255)}, ${clamp(Math.round(g + delta), 0, 255)}, ${clamp(Math.round(b + delta), 0, 255)})`;
}

function createVisualRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
class IsoRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.width = 0;
    this.height = 0;
    this.dpr = 1;

    this.lightCanvas = document.createElement('canvas');
    this.lightCtx = this.lightCanvas.getContext('2d');

    this.terrainCache = null;
    this.fogCache = null;
    this.aoSprite = this._createAoSprite();
    this.vignetteCanvas = null;
    this.mistWisps = [];
    this.innerMistWisps = [];

    this.particles = [];
    this._initParticles();

    this.resize();
  }

  _initParticles() {
    for (let i = 0; i < 18; i++) {
      this.particles.push({
        kind: 'smoke',
        x: 0,
        y: 0,
        vx: 4 + Math.random() * 5,
        vy: -(12 + Math.random() * 12),
        life: Math.random(),
        size: 3.5 + Math.random() * 5.5,
        seed: Math.random() * Math.PI * 2,
      });
    }
    for (let i = 0; i < 18; i++) {
      this.particles.push({
        kind: 'spark',
        x: 0,
        y: 0,
        vx: (Math.random() - 0.5) * 14,
        vy: -(22 + Math.random() * 24),
        life: Math.random(),
        size: 1.0 + Math.random() * 1.4,
        seed: Math.random() * Math.PI * 2,
      });
    }
    for (let i = 0; i < 8; i++) {
      this.particles.push({
        kind: 'chimney',
        x: 0,
        y: 0,
        vx: 5 + Math.random() * 4,
        vy: -(8 + Math.random() * 7),
        life: Math.random(),
        size: 2.5 + Math.random() * 3.5,
        seed: Math.random() * Math.PI * 2,
      });
    }
    for (let i = 0; i < 26; i++) {
      this.particles.push({
        kind: 'ambient',
        x: (Math.random() - 0.5) * 540,
        y: (Math.random() - 0.5) * 300,
        vx: (Math.random() - 0.5) * 5,
        vy: (Math.random() - 0.5) * 3.5,
        life: Math.random(),
        size: 1.1 + Math.random() * 1.5,
        seed: Math.random() * Math.PI * 2,
      });
    }
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(1, rect.width);
    this.height = Math.max(1, rect.height);

    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);

    this.lightCanvas.width = Math.max(1, Math.round(this.width * 0.5));
    this.lightCanvas.height = Math.max(1, Math.round(this.height * 0.5));

    // Cacheia a vinheta na resolução atual (evita createRadialGradient tela cheia todo frame)
    this.vignetteCanvas = document.createElement('canvas');
    this.vignetteCanvas.width = Math.max(1, Math.round(this.width * 0.5));
    this.vignetteCanvas.height = Math.max(1, Math.round(this.height * 0.5));
    const vctx = this.vignetteCanvas.getContext('2d');
    const vw = this.vignetteCanvas.width;
    const vh = this.vignetteCanvas.height;
    const outerR = Math.hypot(vw * 0.5, vh * 0.5);
    const grad = vctx.createRadialGradient(vw * 0.5, vh * 0.5, outerR * 0.48, vw * 0.5, vh * 0.5, outerR);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    grad.addColorStop(1, 'rgba(5, 8, 10, 1)');
    vctx.fillStyle = grad;
    vctx.fillRect(0, 0, vw, vh);
  }

  _createAoSprite() {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 32;
    const g = c.getContext('2d');
    g.save();
    g.translate(32, 16);
    g.scale(1, 0.5);
    const grad = g.createRadialGradient(0, 0, 4, 0, 0, 30);
    grad.addColorStop(0, 'rgba(4, 7, 5, 1)');
    grad.addColorStop(0.65, 'rgba(4, 7, 5, 0.45)');
    grad.addColorStop(1, 'rgba(4, 7, 5, 0)');
    g.fillStyle = grad;
    g.beginPath();
    g.arc(0, 0, 30, 0, Math.PI * 2);
    g.fill();
    g.restore();
    return c;
  }

  /**
   * Cria padrão procedural de micro-textura de solo úmido (granulação + fibras)
   */
  _createSoilNoisePattern(targetCtx) {
    const pCanvas = document.createElement('canvas');
    pCanvas.width = 128;
    pCanvas.height = 128;
    const pctx = pCanvas.getContext('2d');
    const rng = createVisualRng(4411);

    for (let i = 0; i < 950; i++) {
      const x = rng() * 128;
      const y = rng() * 128;
      const dark = rng() < 0.58;
      pctx.fillStyle = dark
        ? `rgba(12, 16, 11, ${(0.04 + rng() * 0.09).toFixed(3)})`
        : `rgba(170, 162, 130, ${(0.03 + rng() * 0.06).toFixed(3)})`;
      pctx.fillRect(x, y, 1 + rng() * 2.2, 1 + rng() * 1.4);
    }
    return targetCtx.createPattern(pCanvas, 'repeat');
  }

  /**
   * Pré-renderiza o terreno procedural rico (solo úmido, trilhas desgastadas,
   * raízes expostas, folhas secas, pedras com relevo e neblina de guerra suave).
   */
  _ensureWorldCaches(world) {
    if (this.terrainCache && this.fogCache) return;

    const padX = 120;
    const padY = 120;
    const minX = -world.size * TILE_WIDTH * 0.5 - padX;
    const maxX = world.size * TILE_WIDTH * 0.5 + padX;
    const minY = -padY;
    const maxY = world.size * TILE_HEIGHT + padY;
    const w = Math.ceil(maxX - minX);
    const h = Math.ceil(maxY - minY);

    const terrainCanvas = document.createElement('canvas');
    terrainCanvas.width = w;
    terrainCanvas.height = h;
    const tctx = terrainCanvas.getContext('2d');

    tctx.save();
    tctx.translate(-minX, -minY);

    const top = gridToWorld(0, 0);
    const right = gridToWorld(world.size - 1, 0);
    const bottom = gridToWorld(world.size - 1, world.size - 1);
    const left = gridToWorld(0, world.size - 1);
    const hw = TILE_WIDTH * 0.5;
    const hh = TILE_HEIGHT * 0.5;

    tctx.beginPath();
    tctx.moveTo(top.x, top.y - hh);
    tctx.lineTo(right.x + hw, right.y);
    tctx.lineTo(bottom.x, bottom.y + hh);
    tctx.lineTo(left.x - hw, left.y);
    tctx.closePath();
    tctx.clip();

    // 1. Base de solo úmido de mata fechada
    tctx.fillStyle = '#1b241b';
    tctx.fillRect(minX, minY, w, h);

    const centerPos = gridToWorld(world.center, world.center);
    const hq = world.structures.find((s) => s.kind === 'treehouse');
    const hqPos = hq
      ? gridToWorld(hq.col + (hq.width - 1) * 0.5, hq.row + (hq.height - 1) * 0.5)
      : centerPos;
    const campfire = world.structures.find((s) => s.kind === 'campfire');
    const firePos = campfire ? gridToWorld(campfire.col, campfire.row) : centerPos;
    const depot = world.structures.find((s) => s.kind === 'depot');
    const depotPos = depot ? gridToWorld(depot.col, depot.row) : null;
    const watchpost = world.structures.find((s) => s.kind === 'watchpost');
    const watchPos = watchpost ? gridToWorld(watchpost.col, watchpost.row) : null;

    const paintIsoBlob = (cx, cy, rx, innerColor, midColor, outerColor) => {
      tctx.save();
      tctx.translate(cx, cy);
      tctx.scale(1, 0.5);
      const grad = tctx.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
      grad.addColorStop(0, innerColor);
      if (midColor) grad.addColorStop(0.55, midColor);
      grad.addColorStop(1, outerColor);
      tctx.fillStyle = grad;
      tctx.beginPath();
      tctx.arc(0, 0, rx, 0, Math.PI * 2);
      tctx.fill();
      tctx.restore();
    };

    // 2. Clareira de grama orgânica com transição gradual para solo de floresta
    paintIsoBlob(
      centerPos.x,
      centerPos.y,
      380,
      'rgba(62, 76, 49, 0.96)',
      'rgba(45, 58, 39, 0.86)',
      'rgba(27, 36, 27, 0)'
    );

    const rng = createVisualRng(90210);

    // 3. Micro-variações amplas de solo úmido, musgo, barro e relva seca
    for (let i = 0; i < 85; i++) {
      const ang = rng() * Math.PI * 2;
      const dist = 30 + rng() * 330;
      const px = centerPos.x + Math.cos(ang) * dist;
      const py = centerPos.y + Math.sin(ang) * dist * 0.5;
      const r = 24 + rng() * 72;
      const roll = rng();
      if (roll < 0.34) {
        paintIsoBlob(px, py, r, 'rgba(75, 88, 54, 0.35)', 'rgba(62, 74, 47, 0.14)', 'rgba(62, 74, 47, 0)');
      } else if (roll < 0.68) {
        paintIsoBlob(px, py, r, 'rgba(32, 43, 30, 0.42)', 'rgba(28, 38, 27, 0.16)', 'rgba(28, 38, 27, 0)');
      } else if (roll < 0.86) {
        paintIsoBlob(px, py, r, 'rgba(88, 79, 51, 0.30)', 'rgba(74, 66, 44, 0.12)', 'rgba(74, 66, 44, 0)');
      } else {
        // Solo úmido / barro escuro
        paintIsoBlob(px, py, r * 0.8, 'rgba(46, 39, 31, 0.38)', 'rgba(42, 36, 29, 0.14)', 'rgba(42, 36, 29, 0)');
      }
    }

    // 4. Terra batida desgastada ao redor da Casa na Árvore, Fogueira e construções
    paintIsoBlob(hqPos.x, hqPos.y + 4, 175, 'rgba(84, 69, 50, 0.92)', 'rgba(72, 60, 44, 0.6)', 'rgba(58, 52, 39, 0)');
    paintIsoBlob(firePos.x, firePos.y, 102, 'rgba(92, 75, 53, 0.9)', 'rgba(76, 62, 45, 0.48)', 'rgba(66, 56, 41, 0)');
    if (depotPos) paintIsoBlob(depotPos.x, depotPos.y, 76, 'rgba(80, 67, 49, 0.78)', 'rgba(68, 58, 43, 0.32)', 'rgba(68, 58, 43, 0)');
    if (watchPos) paintIsoBlob(watchPos.x, watchPos.y, 72, 'rgba(76, 64, 48, 0.7)', 'rgba(62, 54, 40, 0.28)', 'rgba(62, 54, 40, 0)');

    // 5. Trilhas de terra batida desgastadas com núcleo claro e borda de barro úmido
    const paintWornTrail = (p1, p2, width) => {
      const steps = 20;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const wobX = Math.sin(t * Math.PI * 2.2) * 8;
        const wobY = Math.cos(t * Math.PI * 2.2) * 4;
        const x = lerp(p1.x, p2.x, t) + wobX;
        const y = lerp(p1.y, p2.y, t) + wobY;
        // Borda úmida mais escura
        paintIsoBlob(x, y, width * 1.15, 'rgba(56, 46, 34, 0.36)', 'rgba(48, 40, 30, 0.14)', 'rgba(48, 40, 30, 0)');
        // Centro pisoteado mais seco
        paintIsoBlob(x, y, width * 0.72, 'rgba(96, 80, 58, 0.44)', 'rgba(84, 70, 51, 0.18)', 'rgba(84, 70, 51, 0)');
      }
    };
    paintWornTrail(hqPos, firePos, 36);
    if (depotPos) paintWornTrail(hqPos, depotPos, 30);
    if (watchPos) paintWornTrail(hqPos, watchPos, 28);
    if (depotPos) paintWornTrail(firePos, depotPos, 24);

    // 6. Aplica padrão de granulação procedural de solo úmido sobre toda a área
    const soilPattern = this._createSoilNoisePattern(tctx);
    if (soilPattern) {
      tctx.fillStyle = soilPattern;
      tctx.fillRect(minX, minY, w, h);
    }

    // 7. Raízes expostas serpenteando pelo solo a partir do carvalho central
    const drawExposedRoot = (sx, sy, angle, len, thick) => {
      const ex = sx + Math.cos(angle) * len;
      const ey = sy + Math.sin(angle) * len * 0.52;
      const mx = (sx + ex) * 0.5 + Math.cos(angle + 1.2) * (len * 0.14);
      const my = (sy + ey) * 0.5 + Math.sin(angle + 1.2) * (len * 0.08);

      // Oclusão escura sob a raiz
      tctx.strokeStyle = 'rgba(12, 10, 8, 0.55)';
      tctx.lineWidth = thick + 2.2;
      tctx.lineCap = 'round';
      tctx.beginPath();
      tctx.moveTo(sx, sy + 1.8);
      tctx.quadraticCurveTo(mx, my + 2, ex, ey + 1.4);
      tctx.stroke();

      // Corpo da raiz
      tctx.strokeStyle = '#4a3524';
      tctx.lineWidth = thick;
      tctx.beginPath();
      tctx.moveTo(sx, sy);
      tctx.quadraticCurveTo(mx, my, ex, ey);
      tctx.stroke();

      // Realce superior da casca
      tctx.strokeStyle = '#6c5037';
      tctx.lineWidth = Math.max(1, thick * 0.42);
      tctx.beginPath();
      tctx.moveTo(sx, sy - thick * 0.25);
      tctx.quadraticCurveTo(mx, my - thick * 0.25, ex, ey - thick * 0.15);
      tctx.stroke();
    };

    for (let i = 0; i < 9; i++) {
      const ang = (i / 9) * Math.PI * 2 + (rng() - 0.5) * 0.35;
      drawExposedRoot(hqPos.x + Math.cos(ang) * 18, hqPos.y + Math.sin(ang) * 9, ang, 34 + rng() * 34, 2.6 + rng() * 2.0);
    }

    // Leito de cinzas e terra queimada sob a fogueira
    paintIsoBlob(firePos.x, firePos.y, 28, 'rgba(20, 17, 15, 0.86)', 'rgba(42, 34, 28, 0.48)', 'rgba(42, 34, 28, 0)');

    // 8. Folhas secas, tufos de mato em 2 tons e pedras com relevo sombreado
    for (let i = 0; i < 820; i++) {
      const ang = rng() * Math.PI * 2;
      const dist = Math.sqrt(rng()) * 380;
      const gx = centerPos.x + Math.cos(ang) * dist;
      const gy = centerPos.y + Math.sin(ang) * dist * 0.5;
      const dHq = Math.hypot(gx - hqPos.x, (gy - hqPos.y) * 2);
      const dFire = Math.hypot(gx - firePos.x, (gy - firePos.y) * 2);

      // Folhas secas caídas (mais concentradas sob o carvalho e na borda da mata)
      if (rng() < 0.46) {
        const leafColors = ['rgba(116, 78, 44, 0.42)', 'rgba(134, 96, 52, 0.36)', 'rgba(92, 68, 40, 0.42)'];
        tctx.fillStyle = leafColors[Math.floor(rng() * leafColors.length)];
        tctx.beginPath();
        tctx.ellipse(gx, gy, 1.8 + rng() * 2.2, 0.9 + rng() * 1.1, rng() * Math.PI, 0, Math.PI * 2);
        tctx.fill();
        continue;
      }

      // Tufos de mato orgânicos
      if (dHq > 86 && dFire > 52 && rng() < 0.72) {
        const blades = 3 + Math.floor(rng() * 3);
        const hBlade = 4.2 + rng() * 6;
        const shade = Math.floor(rng() * 18 - 9);
        tctx.fillStyle = 'rgba(10, 15, 10, 0.28)';
        tctx.beginPath();
        tctx.ellipse(gx, gy + 0.9, 4.4, 1.9, 0, 0, Math.PI * 2);
        tctx.fill();

        tctx.strokeStyle = adjustRgb(56, 75, 44, shade);
        tctx.lineWidth = 1.15;
        tctx.lineCap = 'round';
        for (let b = 0; b < blades; b++) {
          const spread = (b - (blades - 1) * 0.5) * 2.3;
          tctx.beginPath();
          tctx.moveTo(gx + spread * 0.35, gy);
          tctx.quadraticCurveTo(gx + spread * 0.85, gy - hBlade * 0.6, gx + spread * 1.4, gy - hBlade * (0.75 + rng() * 0.35));
          tctx.stroke();
        }
      } else if (dHq > 54 && dFire > 30) {
        // Pedra com relevo sombreado (sombra + base escura + topo iluminado)
        const rx = 2.0 + rng() * 3.2;
        const ry = rx * (0.5 + rng() * 0.22);
        tctx.fillStyle = 'rgba(8, 10, 8, 0.35)';
        tctx.beginPath();
        tctx.ellipse(gx + 1.2, gy + 1.1, rx * 1.05, ry * 1.05, 0, 0, Math.PI * 2);
        tctx.fill();

        const stoneBase = 68 + Math.floor(rng() * 24);
        tctx.fillStyle = `rgb(${stoneBase}, ${stoneBase + 2}, ${stoneBase - 2})`;
        tctx.beginPath();
        tctx.ellipse(gx, gy, rx, ry, rng() * 0.5, 0, Math.PI * 2);
        tctx.fill();

        tctx.fillStyle = `rgb(${stoneBase + 26}, ${stoneBase + 28}, ${stoneBase + 22})`;
        tctx.beginPath();
        tctx.ellipse(gx - rx * 0.24, gy - ry * 0.25, rx * 0.52, ry * 0.45, 0, 0, Math.PI * 2);
        tctx.fill();
      }
    }

    tctx.restore();
    this.terrainCache = { canvas: terrainCanvas, minX, minY, w, h };

    // =========================================================
    // Cache suave de Neblina de Guerra (Fog of War)
    // =========================================================
    const fogCanvas = document.createElement('canvas');
    fogCanvas.width = Math.ceil(w * 0.5);
    fogCanvas.height = Math.ceil(h * 0.5);
    const fctx = fogCanvas.getContext('2d');

    fctx.save();
    fctx.scale(0.5, 0.5);
    fctx.translate(-minX, -minY);

    fctx.fillStyle = 'rgba(8, 12, 14, 0.96)';
    fctx.fillRect(minX, minY, w, h);

    fctx.globalCompositeOperation = 'destination-out';
    for (let r = 0; r < world.size; r++) {
      for (let c = 0; c < world.size; c++) {
        const tile = world.tiles[r][c];
        const visibility = 1 - tile.fog;
        if (visibility <= 0.02) continue;

        const pos = gridToWorld(c, r);
        fctx.save();
        fctx.translate(pos.x, pos.y);
        fctx.scale(1, 0.56);
        const rad = 68 + visibility * 24;
        const grad = fctx.createRadialGradient(0, 0, rad * 0.18, 0, 0, rad);
        grad.addColorStop(0, `rgba(0, 0, 0, ${clamp(visibility * 1.15, 0, 1).toFixed(3)})`);
        grad.addColorStop(0.6, `rgba(0, 0, 0, ${(visibility * 0.52).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        fctx.fillStyle = grad;
        fctx.beginPath();
        fctx.arc(0, 0, rad, 0, Math.PI * 2);
        fctx.fill();
        fctx.restore();
      }
    }
    fctx.restore();

    this.fogCache = { canvas: fogCanvas, minX, minY, w, h };

    // Névoa volumétrica externa e interna serpenteando entre as árvores
    this.mistWisps = [];
    for (let i = 0; i < 28; i++) {
      const ang = (i / 28) * Math.PI * 2 + rng() * 0.25;
      const dist = 235 + rng() * 155;
      this.mistWisps.push({
        baseX: centerPos.x + Math.cos(ang) * dist,
        baseY: centerPos.y + Math.sin(ang) * dist * 0.52,
        rx: 80 + rng() * 75,
        ry: 34 + rng() * 32,
        speed: 0.14 + rng() * 0.2,
        phase: rng() * Math.PI * 2,
        alpha: 0.13 + rng() * 0.14,
      });
    }
  }

  /**
   * Iluminação direcional realista: vetor solar muda ângulo e comprimento das sombras
   * (longas ao amanhecer/entardecer, curtas ao meio-dia) + intensidade de god rays.
   */
  getLightingState(dayFraction, isRedMoon = false) {
    let darkness = 0;
    let tint = { r: 14, g: 24, b: 42 };
    let warmGlow = 0;
    let shadowDx = 12;
    let shadowDy = 4;
    let shadowLen = 1.0;
    let shadowAlpha = 0.38;
    let sunIntensity = 0;
    let sunDirX = -1; // -1 = luz vem da esquerda, +1 = luz vem da direita

    const nightTint = isRedMoon ? { r: 68, g: 12, b: 18 } : { r: 9, g: 17, b: 33 };

    if (dayFraction < 0.22) {
      darkness = isRedMoon ? 0.72 : 0.77;
      tint = nightTint;
      warmGlow = 1;
      shadowDx = -8;
      shadowDy = 4;
      shadowLen = 0.85;
      shadowAlpha = 0.26;
      sunIntensity = 0;
    } else if (dayFraction < 0.32) {
      // Amanhecer: sombras muito longas para a esquerda, luz quente rasante
      const t = (dayFraction - 0.22) / 0.1;
      darkness = lerp(0.76, 0.05, t);
      tint = {
        r: Math.round(lerp(nightTint.r, 78, Math.sin(t * Math.PI))),
        g: Math.round(lerp(nightTint.g, 46, Math.sin(t * Math.PI))),
        b: Math.round(lerp(nightTint.b, 28, t)),
      };
      warmGlow = lerp(1, 0.14, t);
      shadowDx = lerp(-24, -15, t);
      shadowDy = lerp(7, 4, t);
      shadowLen = lerp(1.9, 1.35, t);
      shadowAlpha = lerp(0.28, 0.44, t);
      sunIntensity = t * 0.85;
      sunDirX = 1;
    } else if (dayFraction < 0.73) {
      // Dia: sol cruza o céu (sombras longas -> curtas ao meio-dia -> longas à tarde)
      const t = (dayFraction - 0.32) / 0.41; // 0 = manhã, 0.5 = meio-dia, 1 = fim da tarde
      const noonProx = 1 - Math.abs(t - 0.5) * 2; // 1 ao meio-dia, 0 nas pontas
      darkness = 0.03;
      tint = { r: 20, g: 26, b: 22 };
      warmGlow = 0.1;
      shadowDx = lerp(-16, 17, t);
      shadowDy = lerp(5, 2.2, noonProx);
      shadowLen = lerp(1.45, 0.65, noonProx);
      shadowAlpha = lerp(0.42, 0.48, noonProx);
      sunIntensity = 0.55 + noonProx * 0.35;
      sunDirX = t < 0.5 ? 1 : -1;
    } else if (dayFraction < 0.83) {
      // Crepúsculo: sombras muito longas para a direita, tons âmbar/ferrugem
      const t = (dayFraction - 0.73) / 0.1;
      darkness = lerp(0.04, isRedMoon ? 0.72 : 0.77, t);
      const duskPeak = Math.sin(t * Math.PI);
      tint = {
        r: Math.round(lerp(nightTint.r, 118, duskPeak * 0.68)),
        g: Math.round(lerp(nightTint.g, 42, duskPeak * 0.46)),
        b: Math.round(lerp(nightTint.b, 24, duskPeak * 0.38)),
      };
      warmGlow = lerp(0.14, 1, t);
      shadowDx = lerp(18, 25, t);
      shadowDy = lerp(4, 8, t);
      shadowLen = lerp(1.5, 2.0, t);
      shadowAlpha = lerp(0.44, 0.25, t);
      sunIntensity = (1 - t) * 0.75;
      sunDirX = -1;
    } else {
      darkness = isRedMoon ? 0.72 : 0.77;
      tint = nightTint;
      warmGlow = 1;
      shadowDx = 8;
      shadowDy = 4;
      shadowLen = 0.85;
      shadowAlpha = 0.26;
      sunIntensity = 0;
    }

    return { darkness, tint, warmGlow, shadowDx, shadowDy, shadowLen, shadowAlpha, sunIntensity, sunDirX };
  }

  /**
   * Calcula vetor de sombra local: durante o dia usa o sol; à noite reage à fogueira!
   */
  _getLocalShadowVec(x, y, firePos, lighting, elapsed) {
    if (lighting.warmGlow > 0.55 && firePos) {
      const dx = x - firePos.x;
      const dy = y - firePos.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 14 && dist < 210) {
        const flicker = 1 + Math.sin(elapsed * 12 + x * 0.05) * 0.1;
        const influence = (1 - dist / 210) * lighting.warmGlow;
        const awayX = (dx / dist) * 20 * flicker;
        const awayY = (dy / dist) * 10 * flicker;
        return {
          dx: lerp(lighting.shadowDx, awayX, influence),
          dy: lerp(lighting.shadowDy, awayY, influence),
          alpha: clamp(lighting.shadowAlpha + influence * 0.22, 0.2, 0.55),
        };
      }
    }
    return { dx: lighting.shadowDx, dy: lighting.shadowDy, alpha: lighting.shadowAlpha };
  }

  render(world, camera, state, elapsed, dt) {
    const cw = Math.round(this.canvas.clientWidth || window.innerWidth);
    const ch = Math.round(this.canvas.clientHeight || window.innerHeight);
    if (cw > 0 && ch > 0 && (Math.abs(cw - this.width) > 1 || Math.abs(ch - this.height) > 1)) {
      this.resize();
    }

    this._ensureWorldCaches(world);

    const ctx = this.ctx;
    const isRedMoon = state.day > 0 && state.day % RED_MOON_INTERVAL === 0;
    const lighting = this.getLightingState(state.dayFraction, isRedMoon);
    const campfire = world.structures.find((s) => s.kind === 'campfire');
    const firePos = campfire ? gridToWorld(campfire.col, campfire.row) : null;

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    ctx.fillStyle = '#090d0f';
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.save();
    ctx.translate(this.width * 0.5, this.height * 0.5);
    ctx.scale(camera.zoom, camera.zoom);
    ctx.translate(-camera.x, -camera.y);

    // 1. Terreno procedural em cache
    ctx.drawImage(
      this.terrainCache.canvas,
      this.terrainCache.minX,
      this.terrainCache.minY,
      this.terrainCache.w,
      this.terrainCache.h
    );

    if (state.showGrid) {
      this._drawBuildGrid(ctx, world);
    }

    if (state.selected && state.selected.type === 'structure' && state.selected.entity.rangeTiles) {
      const s = state.selected.entity;
      const pos = gridToWorld(s.col + (s.width - 1) * 0.5, s.row + (s.height - 1) * 0.5);
      this._drawRangeCircle(ctx, pos.x, pos.y, s.rangeTiles, 'rgba(216, 170, 88, 0.78)');
    }
    if (
      state.placement &&
      state.placement.blueprint &&
      state.placement.blueprint.rangeTiles &&
      state.placement.cells &&
      state.placement.cells.length > 0
    ) {
      const lastCell = state.placement.cells[state.placement.cells.length - 1];
      const pos = gridToWorld(lastCell.col, lastCell.row);
      this._drawRangeCircle(
        ctx,
        pos.x,
        pos.y,
        state.placement.blueprint.rangeTiles,
        lastCell.valid ? 'rgba(116, 206, 130, 0.78)' : 'rgba(220, 88, 88, 0.72)'
      );
    }

    // 2. Painter's Algorithm com Frustum Culling (pula tiles/árvores fora da tela)
    const halfViewW = (this.width * 0.5) / camera.zoom + 110;
    const halfViewH = (this.height * 0.5) / camera.zoom + 120;
    const viewMinX = camera.x - halfViewW;
    const viewMaxX = camera.x + halfViewW;
    const viewMinY = camera.y - halfViewH;
    const viewMaxY = camera.y + halfViewH;

    const drawList = [];

    for (let r = 0; r < world.size; r++) {
      for (let c = 0; c < world.size; c++) {
        const tile = world.tiles[r][c];
        if (tile.fog >= 0.97) continue;
        if (tile.props.length === 0 && tile.trees.length === 0) continue;

        const pos = gridToWorld(c, r);
        if (pos.x < viewMinX || pos.x > viewMaxX || pos.y < viewMinY || pos.y > viewMaxY) {
          continue;
        }

        for (const p of tile.props) {
          drawList.push({
            depth: c + r + p.oy * 0.02,
            draw: () => this._drawProp(ctx, pos.x + p.ox, pos.y + p.oy, p, lighting),
          });
        }
        for (const t of tile.trees) {
          drawList.push({
            depth: c + r + 0.15 + t.oy * 0.02,
            draw: () => this._drawTree(ctx, pos.x + t.ox, pos.y + t.oy, t, lighting, firePos, elapsed),
          });
        }
      }
    }

    // Índice rápido de células conectáveis (muralhas e portões construídos + prévia atual)
    const wallLookup = this._buildWallLookup(world, state.placement);

    for (const s of world.structures) {
      const centerCol = s.col + (s.width - 1) * 0.5;
      const centerRow = s.row + (s.height - 1) * 0.5;
      const isSelected = state.selected && state.selected.type === 'structure' && state.selected.entity.id === s.id;
      const depth = s.col + s.width - 1 + (s.row + s.height - 1) + 0.25;
      const conns =
        s.kind === 'wall' || s.kind === 'gate'
          ? this._getWallConnections(wallLookup, s.col, s.row)
          : null;

      drawList.push({
        depth,
        draw: () => {
          const pos = gridToWorld(centerCol, centerRow);
          const sv = this._getLocalShadowVec(pos.x, pos.y, firePos, lighting, elapsed);
          this._drawStructureByKind(ctx, s.kind, pos.x, pos.y, lighting, sv, elapsed, isSelected, s.integrity, conns);
          if (s.repairable && s.integrity < s.maxIntegrity - 0.5) {
            this._drawIntegrityBar(ctx, pos.x, pos.y + 13, s.integrity / s.maxIntegrity);
          }
        },
      });
    }

    if (world.dog && !world.dog.onExpedition) {
      const dog = world.dog;
      const isDogSelected = state.selected && state.selected.type === 'dog';
      drawList.push({
        depth: dog.col + dog.row + 0.34,
        draw: () => {
          const pos = gridToWorld(dog.col, dog.row);
          const sv = this._getLocalShadowVec(pos.x, pos.y, firePos, lighting, elapsed);
          this._drawGuardDog(ctx, pos.x, pos.y, dog, sv, elapsed, isDogSelected);
        },
      });
    }

    if (world.enemies) {
      for (const enemy of world.enemies) {
        drawList.push({
          depth: enemy.col + enemy.row + 0.36,
          draw: () => {
            const pos = gridToWorld(enemy.col, enemy.row);
            const sv = this._getLocalShadowVec(pos.x, pos.y, firePos, lighting, elapsed);
            this._drawEnemy(ctx, pos.x, pos.y, enemy, sv, elapsed);
          },
        });
      }
    }

    if (state.placement && state.placement.blueprint && state.placement.cells) {
      const bp = state.placement.blueprint;
      for (const cell of state.placement.cells) {
        const pos = gridToWorld(cell.col, cell.row);
        const conns =
          bp.kind === 'wall' || bp.kind === 'gate'
            ? this._getWallConnections(wallLookup, cell.col, cell.row)
            : null;
        drawList.push({
          depth: cell.col + cell.row + 0.45,
          draw: () => this._drawPlacementPreview(ctx, pos.x, pos.y, bp, cell.valid, lighting, elapsed, conns),
        });
      }
    }

    for (let i = 0; i < world.survivors.length; i++) {
      const surv = world.survivors[i];
      if (surv.onExpedition) continue;
      const isSelected = state.selected && state.selected.type === 'survivor' && state.selected.entity.id === surv.id;
      const distFire = campfire ? Math.hypot(surv.col - campfire.col, surv.row - campfire.row) : 99;
      drawList.push({
        depth: surv.col + surv.row + 0.35,
        draw: () => {
          const pos = gridToWorld(surv.col, surv.row);
          const sv = this._getLocalShadowVec(pos.x, pos.y, firePos, lighting, elapsed);
          this._drawSurvivor(ctx, pos.x, pos.y, surv, lighting, sv, elapsed, i, distFire < 2.3, isSelected);
        },
      });
    }

    drawList.sort((a, b) => a.depth - b.depth);
    for (const item of drawList) {
      item.draw();
    }

    // 3. Partículas, projéteis, explosões e alertas do Cão
    this._updateAndDrawParticles(ctx, world, dt, state.speed, lighting, elapsed);
    this._drawProjectilesAndExplosions(ctx, world);
    if (world.dog && world.dog.alertActive && !world.dog.onExpedition && state.nextWaveDirs) {
      this._drawWaveAlertBeacons(ctx, world, state.nextWaveDirs, elapsed, isRedMoon);
    }

    // 4. Neblina de Guerra + neblina volumétrica serpenteando nas bordas (com culling)
    this._drawFogOfWar(ctx, elapsed, lighting.darkness, viewMinX, viewMaxX, viewMinY, viewMaxY);

    // 4.5 Poeira de construção, alertas sobre estruturas paradas e textos flutuantes
    this._drawDustBursts(ctx, world.dustBursts);
    this._drawStructureAlerts(ctx, world, state, elapsed);
    this._drawFloatingTexts(ctx, world.floatingTexts);

    ctx.restore(); // fim da câmera

    // 5. God Rays (raios de sol atravessando a copa das árvores durante o dia)
    if (lighting.sunIntensity > 0.15) {
      this._drawGodRays(ctx, lighting, elapsed);
    }

    // 6. Iluminação Dinâmica Dia/Noite + Luzes Quentes
    this._drawLightingOverlay(ctx, world, camera, lighting, elapsed);

    // 7. Vinheta atmosférica
    this._drawVignette(ctx, lighting.darkness);

    ctx.restore();
  }

  _drawGodRays(ctx, lighting, elapsed) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const intensity = lighting.sunIntensity * 0.085;
    const tilt = lighting.shadowDx * 5.5;

    for (let i = 0; i < 5; i++) {
      const baseX = this.width * (0.12 + i * 0.2) + Math.sin(elapsed * 0.25 + i) * 18;
      const wTop = 44 + (i % 2) * 28;
      const wBot = wTop * 2.2;
      const rayAlpha = intensity * (0.7 + Math.sin(elapsed * 0.6 + i * 1.4) * 0.3);

      const grad = ctx.createLinearGradient(baseX, 0, baseX + tilt, this.height * 0.85);
      grad.addColorStop(0, `rgba(255, 224, 165, ${rayAlpha.toFixed(3)})`);
      grad.addColorStop(0.55, `rgba(240, 205, 145, ${(rayAlpha * 0.45).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(240, 205, 145, 0)');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(baseX - wTop * 0.5, -10);
      ctx.lineTo(baseX + wTop * 0.5, -10);
      ctx.lineTo(baseX + tilt + wBot * 0.5, this.height * 0.9);
      ctx.lineTo(baseX + tilt - wBot * 0.5, this.height * 0.9);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  _drawBuildGrid(ctx, world) {
    const hw = TILE_WIDTH * 0.5;
    const hh = TILE_HEIGHT * 0.5;
    ctx.strokeStyle = 'rgba(214, 224, 204, 0.14)';
    ctx.lineWidth = 0.85;

    for (let r = 0; r < world.size; r++) {
      for (let c = 0; c < world.size; c++) {
        const tile = world.tiles[r][c];
        if (tile.fog > 0.5 || tile.type === TILE_TYPES.DENSE_FOREST) continue;
        const { x, y } = gridToWorld(c, r);
        ctx.beginPath();
        ctx.moveTo(x, y - hh);
        ctx.lineTo(x + hw, y);
        ctx.lineTo(x, y + hh);
        ctx.lineTo(x - hw, y);
        ctx.closePath();
        ctx.stroke();
      }
    }
  }

  _drawAmbientOcclusion(ctx, rx, ry, alpha = 0.44) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.drawImage(this.aoSprite, -rx, 1 - ry, rx * 2, ry * 2);
    ctx.restore();
  }

  _drawProp(ctx, x, y, prop, lighting) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(prop.scale, prop.scale);

    // Oclusão + sombra projetada direcional
    this._drawAmbientOcclusion(ctx, 8.5, 4.2, 0.34);
    ctx.fillStyle = `rgba(5, 8, 6, ${(lighting.shadowAlpha * 0.72).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(lighting.shadowDx * 0.28, lighting.shadowDy * 0.25 + 1.5, 8.5, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    if (prop.kind === 'rock') {
      ctx.fillStyle = '#4e5450';
      ctx.beginPath();
      ctx.moveTo(-8, 1);
      ctx.lineTo(-5, -5.5);
      ctx.lineTo(2, -6.5);
      ctx.lineTo(8.5, -1);
      ctx.lineTo(5, 3.2);
      ctx.lineTo(-5.5, 3.2);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#70776f';
      ctx.beginPath();
      ctx.moveTo(-5, -5.5);
      ctx.lineTo(2, -6.5);
      ctx.lineTo(1, -1);
      ctx.lineTo(-5.5, -0.5);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(72, 92, 56, 0.7)';
      ctx.beginPath();
      ctx.ellipse(-2, -4.5, 3.2, 1.4, -0.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (prop.kind === 'stump') {
      ctx.fillStyle = '#463222';
      ctx.beginPath();
      ctx.moveTo(-5.5, 2);
      ctx.lineTo(-4.2, -4.8);
      ctx.lineTo(4.2, -4.8);
      ctx.lineTo(5.8, 2);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#7c5f42';
      ctx.beginPath();
      ctx.ellipse(0, -4.8, 4.3, 2.1, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (prop.kind === 'bush') {
      ctx.fillStyle = '#22311f';
      ctx.beginPath();
      ctx.arc(-5, -0.5, 5.4, 0, Math.PI * 2);
      ctx.arc(4, -1, 5.5, 0, Math.PI * 2);
      ctx.arc(0, -4.4, 5.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#3e5536';
      ctx.beginPath();
      ctx.arc(-2.5, -3.8, 3.5, 0, Math.PI * 2);
      ctx.arc(2.5, -3.2, 3.1, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  /**
   * Pinheiros e árvores de floresta densa com volume, base escura,
   * pontas iluminadas pelo sol, ambient occlusion e sombra direcional projetada.
   */
  _drawTree(ctx, x, y, tree, lighting, firePos, elapsed) {
    ctx.save();
    ctx.translate(x, y);
    const s = tree.scale;
    const sway = Math.sin(elapsed * 0.95 + x * 0.04 + y * 0.02) * 1.15 * s;
    const sv = this._getLocalShadowVec(x, y, firePos, lighting, elapsed);

    // 1. Ambient Occlusion colado na base do tronco
    this._drawAmbientOcclusion(ctx, 10 * s, 5 * s, 0.42);

    // 2. Sombra direcional projetada (silhueta cônica alongada conforme ângulo solar)
    ctx.fillStyle = `rgba(4, 8, 6, ${(sv.alpha * 0.85).toFixed(2)})`;
    ctx.beginPath();
    ctx.moveTo(-7 * s, 1);
    ctx.lineTo(7 * s, 1);
    ctx.lineTo(sv.dx * 1.35 * s, sv.dy * 1.2 * s + 2);
    ctx.closePath();
    ctx.fill();

    if (tree.variant === 'dead') {
      ctx.strokeStyle = '#342a22';
      ctx.lineWidth = 3.8 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 2);
      ctx.quadraticCurveTo(-2 * s, -12 * s, sway * 0.4, -31 * s);
      ctx.stroke();

      ctx.strokeStyle = '#4c3e32';
      ctx.lineWidth = 1.8 * s;
      ctx.beginPath();
      ctx.moveTo(-1 * s, -14 * s);
      ctx.quadraticCurveTo(-8 * s, -18 * s, -12 * s, -24 * s);
      ctx.moveTo(0, -20 * s);
      ctx.quadraticCurveTo(6 * s, -24 * s, 10 * s, -31 * s);
      ctx.stroke();
    } else if (tree.variant === 'birch') {
      ctx.fillStyle = '#473d34';
      ctx.beginPath();
      ctx.moveTo(-3.2 * s, 2);
      ctx.lineTo(-2 * s, -17 * s);
      ctx.lineTo(2 * s, -17 * s);
      ctx.lineTo(3.4 * s, 2);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = adjustRgb(18, 30, 21, tree.shade * 34);
      ctx.beginPath();
      ctx.arc(-8 * s + sway * 0.5, -21 * s, 10.5 * s, 0, Math.PI * 2);
      ctx.arc(8 * s + sway * 0.5, -20 * s, 10 * s, 0, Math.PI * 2);
      ctx.arc(sway * 0.7, -28 * s, 12 * s, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = adjustRgb(32, 48, 32, tree.shade * 36);
      ctx.beginPath();
      ctx.arc(-5 * s + sway * 0.6, -24 * s, 8.2 * s, 0, Math.PI * 2);
      ctx.arc(5 * s + sway * 0.6, -23 * s, 7.8 * s, 0, Math.PI * 2);
      ctx.arc(sway * 0.8, -31 * s, 9.2 * s, 0, Math.PI * 2);
      ctx.fill();

      // Pontas iluminadas
      ctx.fillStyle = adjustRgb(52, 72, 46, tree.shade * 32);
      ctx.beginPath();
      ctx.arc(lighting.sunDirX * 3 * s + sway * 0.85, -34 * s, 5.5 * s, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Pinheiro denso em 5 camadas com galhos escuros na base e pontas iluminadas
      ctx.fillStyle = '#2e2017';
      ctx.beginPath();
      ctx.moveTo(-3.6 * s, 2);
      ctx.lineTo(-2.2 * s, -15 * s);
      ctx.lineTo(2.2 * s, -15 * s);
      ctx.lineTo(3.6 * s, 2);
      ctx.closePath();
      ctx.fill();

      const tiers = [
        { y: -8, w: 18.5, h: 14, r: 15, g: 27, b: 21 },
        { y: -16, w: 16.0, h: 14.5, r: 19, g: 34, b: 25 },
        { y: -24, w: 13.0, h: 14, r: 24, g: 43, b: 31 },
        { y: -32, w: 9.6, h: 13.5, r: 30, g: 52, b: 37 },
        { y: -39, w: 6.2, h: 11.5, r: 38, g: 64, b: 43 },
      ];

      for (let i = 0; i < tiers.length; i++) {
        const tier = tiers[i];
        const ty = tier.y * s;
        const tw = tier.w * s;
        const th = tier.h * s;
        const tierSway = sway * ((i + 1) / tiers.length);

        // Corpo da camada recortada
        ctx.fillStyle = adjustRgb(tier.r, tier.g, tier.b, tree.shade * 36);
        ctx.beginPath();
        ctx.moveTo(tierSway, ty - th);
        ctx.lineTo(tw * 0.65 + tierSway * 0.4, ty - th * 0.32);
        ctx.lineTo(tw + tierSway * 0.25, ty + 1.8 * s);
        ctx.lineTo(tw * 0.48, ty + 4.2 * s);
        ctx.lineTo(0, ty + 2.4 * s);
        ctx.lineTo(-tw * 0.48, ty + 4.2 * s);
        ctx.lineTo(-tw + tierSway * 0.25, ty + 1.8 * s);
        ctx.lineTo(-tw * 0.65 + tierSway * 0.4, ty - th * 0.32);
        ctx.closePath();
        ctx.fill();

        // Lado sombreado oposto ao sol
        const shadeSide = -lighting.sunDirX;
        ctx.fillStyle = 'rgba(6, 12, 9, 0.32)';
        ctx.beginPath();
        ctx.moveTo(tierSway, ty - th);
        ctx.lineTo(shadeSide * tw + tierSway * 0.25, ty + 1.8 * s);
        ctx.lineTo(shadeSide * tw * 0.45, ty + 4.0 * s);
        ctx.lineTo(0, ty + 2.4 * s);
        ctx.closePath();
        ctx.fill();

        // Pontas iluminadas nos galhos superiores
        if (i >= 2 && lighting.sunIntensity > 0.15) {
          ctx.fillStyle = `rgba(98, 134, 86, ${(0.24 * lighting.sunIntensity).toFixed(2)})`;
          ctx.beginPath();
          ctx.moveTo(tierSway, ty - th);
          ctx.lineTo(lighting.sunDirX * tw * 0.72 + tierSway * 0.35, ty - th * 0.2);
          ctx.lineTo(0, ty - th * 0.35);
          ctx.closePath();
          ctx.fill();
        }
      }
    }

    ctx.restore();
  }

  /**
   * Casa na Árvore detalhada: AO na base, sombra direcional, veios nas tábuas,
   * sacos de suprimentos na varanda, telhado de zinco enferrujado e copa volumétrica.
   */
  _drawTreehouse(ctx, x, y, lighting, sv, elapsed, isSelected) {
    ctx.save();
    ctx.translate(x, y);

    // 1. Ambient Occlusion forte na base do carvalho + sombra projetada direcional
    this._drawAmbientOcclusion(ctx, 42, 20, 0.56);
    ctx.fillStyle = `rgba(4, 7, 6, ${(sv.alpha * 1.1).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(sv.dx * 1.15, sv.dy * 0.9 + 7, 58 * (0.85 + lighting.shadowLen * 0.2), 27, 0, 0, Math.PI * 2);
    ctx.fill();

    if (isSelected) {
      ctx.strokeStyle = 'rgba(232, 178, 96, 0.9)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.ellipse(0, 5, 56, 28, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Raízes monumentais com sombreamento
    ctx.fillStyle = '#332216';
    ctx.beginPath();
    ctx.moveTo(-33, 12);
    ctx.quadraticCurveTo(-21, -1, -15, -18);
    ctx.lineTo(15, -18);
    ctx.quadraticCurveTo(22, 0, 34, 10);
    ctx.quadraticCurveTo(18, 16, 7, 11);
    ctx.quadraticCurveTo(0, 18, -10, 12);
    ctx.quadraticCurveTo(-22, 17, -33, 12);
    ctx.closePath();
    ctx.fill();

    // Tronco central largo com casca detalhada e lado iluminado/sombreado
    ctx.fillStyle = '#4d3726';
    ctx.fillRect(-14.5, -46, 29, 50);
    ctx.fillStyle = '#312116';
    ctx.fillRect(2, -46, 12.5, 50);

    ctx.strokeStyle = 'rgba(22, 14, 8, 0.58)';
    ctx.lineWidth = 1.2;
    for (const bx of [-11, -6, -1.5, 4.5, 9.5]) {
      ctx.beginPath();
      ctx.moveTo(bx, -43);
      ctx.quadraticCurveTo(bx + (bx < 0 ? -1.6 : 1.6), -18, bx * 1.15, 7);
      ctx.stroke();
    }

    // Cinta de ferro enferrujado com rebites
    ctx.strokeStyle = '#5c4d43';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-15, -15);
    ctx.quadraticCurveTo(0, -11, 15, -15);
    ctx.stroke();

    // Vigas diagonais (mãos-francesas) chanfradas
    const drawBrace = (x1, y1, x2, y2) => {
      ctx.strokeStyle = '#291c12';
      ctx.lineWidth = 5.2;
      ctx.beginPath();
      ctx.moveTo(x1, y1 + 1.6);
      ctx.lineTo(x2, y2 + 1.6);
      ctx.stroke();
      ctx.strokeStyle = '#6b5037';
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    };
    drawBrace(-12, -13, -37, -27);
    drawBrace(12, -13, 37, -27);
    drawBrace(-6, -12, -19, -20);
    drawBrace(6, -12, 19, -20);

    // Escada detalhada com sombra e degraus duplos
    ctx.strokeStyle = 'rgba(12, 9, 6, 0.45)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(10, 11);
    ctx.lineTo(16, -21);
    ctx.moveTo(17, 13);
    ctx.lineTo(23, -19);
    ctx.stroke();

    ctx.strokeStyle = '#826646';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(8, 10);
    ctx.lineTo(14, -22);
    ctx.moveTo(15, 12);
    ctx.lineTo(21, -20);
    ctx.stroke();
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 7; i++) {
      const t = i / 6;
      const lx = lerp(8, 14, t);
      const ly = lerp(8, -20, t);
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx + 7, ly + 2);
      ctx.stroke();
    }

    // Plataforma (deck) com tábuas individuais e variação de cor/veios
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, -47);
    ctx.lineTo(45, -27);
    ctx.lineTo(0, -6);
    ctx.lineTo(-45, -27);
    ctx.closePath();
    ctx.fillStyle = '#6b5037';
    ctx.fill();
    ctx.clip();

    for (let i = -42; i <= 42; i += 6) {
      ctx.fillStyle = i % 12 === 0 ? 'rgba(92, 68, 45, 0.45)' : 'rgba(58, 41, 27, 0.35)';
      ctx.beginPath();
      ctx.moveTo(i - 22, -45);
      ctx.lineTo(i - 17, -45);
      ctx.lineTo(i + 28, -17);
      ctx.lineTo(i + 23, -17);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(28, 18, 11, 0.55)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(i - 22, -44);
      ctx.lineTo(i + 24, -18);
      ctx.stroke();
    }
    ctx.restore();

    // Espessura frontal das vigas do deck
    ctx.fillStyle = '#493422';
    ctx.beginPath();
    ctx.moveTo(-45, -27);
    ctx.lineTo(0, -6);
    ctx.lineTo(0, -1);
    ctx.lineTo(-45, -22);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#332317';
    ctx.beginPath();
    ctx.moveTo(45, -27);
    ctx.lineTo(0, -6);
    ctx.lineTo(0, -1);
    ctx.lineTo(45, -22);
    ctx.closePath();
    ctx.fill();

    // Sacos de suprimentos e barril empilhados na varanda esquerda
    ctx.fillStyle = '#7e735c';
    ctx.beginPath();
    ctx.ellipse(-28, -24, 6.2, 3.6, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6c624d';
    ctx.beginPath();
    ctx.ellipse(-24, -27, 5.2, 3.1, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#486673';
    ctx.fillRect(-35, -31, 5.5, 7);

    // Guarda-corpo com postes verticais e travessa
    ctx.strokeStyle = '#826445';
    ctx.lineWidth = 1.7;
    for (const [px, py] of [[-41, -25], [-22, -16], [0, -6], [22, -16], [41, -25]]) {
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px, py - 9.5);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(-41, -34.5);
    ctx.lineTo(0, -15.5);
    ctx.lineTo(41, -34.5);
    ctx.stroke();

    // Copa traseira densa do carvalho
    ctx.fillStyle = '#18251a';
    ctx.beginPath();
    ctx.arc(-29, -68, 25, 0, Math.PI * 2);
    ctx.arc(27, -69, 24, 0, Math.PI * 2);
    ctx.arc(0, -85, 29, 0, Math.PI * 2);
    ctx.fill();

    // Parede esquerda da cabine (tábuas individuais com veios + chapa de zinco rebitada)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-27, -33);
    ctx.lineTo(0, -21);
    ctx.lineTo(0, -56);
    ctx.lineTo(-27, -68);
    ctx.closePath();
    ctx.fillStyle = '#624b37';
    ctx.fill();
    ctx.clip();

    for (let dy = -66; dy <= -22; dy += 5.2) {
      ctx.strokeStyle = 'rgba(28, 19, 12, 0.5)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-28, dy);
      ctx.lineTo(2, dy + 12);
      ctx.stroke();
      // Veio sutil na tábua
      ctx.strokeStyle = 'rgba(116, 90, 62, 0.25)';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(-25, dy + 2);
      ctx.lineTo(-4, dy + 10);
      ctx.stroke();
    }
    // Chapa de zinco rebitada
    ctx.fillStyle = '#5a6467';
    ctx.beginPath();
    ctx.moveTo(-23, -38);
    ctx.lineTo(-9, -32);
    ctx.lineTo(-9, -46);
    ctx.lineTo(-23, -52);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#7c533c'; // ponto de ferrugem
    ctx.fillRect(-18, -44, 5, 4);
    ctx.restore();

    // Parede direita da cabine (sombreada + tábuas)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(27, -33);
    ctx.lineTo(0, -21);
    ctx.lineTo(0, -56);
    ctx.lineTo(27, -68);
    ctx.closePath();
    ctx.fillStyle = '#403226';
    ctx.fill();
    ctx.clip();

    ctx.strokeStyle = 'rgba(18, 12, 8, 0.52)';
    ctx.lineWidth = 1;
    for (let dy = -66; dy <= -22; dy += 5.2) {
      ctx.beginPath();
      ctx.moveTo(28, dy);
      ctx.lineTo(-2, dy + 12);
      ctx.stroke();
    }
    // Sombra do beiral do telhado sobre a parede
    ctx.fillStyle = 'rgba(8, 10, 10, 0.36)';
    ctx.fillRect(0, -68, 28, 10);
    ctx.restore();

    // Viga central de canto
    ctx.strokeStyle = '#291e16';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, -21);
    ctx.lineTo(0, -56);
    ctx.stroke();

    // Janela detalhada + derrame quente à noite
    const flicker = 0.91 + Math.sin(elapsed * 6.8) * 0.06 + Math.sin(elapsed * 13.4) * 0.03;
    const winAlpha = clamp(0.2 + lighting.warmGlow * 0.8, 0, 1) * flicker;

    if (lighting.warmGlow > 0.25) {
      const spillGrad = ctx.createRadialGradient(13, -43, 2, 18, -33, 38);
      spillGrad.addColorStop(0, `rgba(255, 190, 88, ${(0.45 * lighting.warmGlow * flicker).toFixed(3)})`);
      spillGrad.addColorStop(1, 'rgba(255, 160, 60, 0)');
      ctx.fillStyle = spillGrad;
      ctx.beginPath();
      ctx.arc(18, -33, 38, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#221912';
    ctx.beginPath();
    ctx.moveTo(7, -36);
    ctx.lineTo(19, -41.5);
    ctx.lineTo(19, -52.5);
    ctx.lineTo(7, -47);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = `rgba(252, 188, 88, ${winAlpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.moveTo(8.5, -37.5);
    ctx.lineTo(17.5, -41.6);
    ctx.lineTo(17.5, -50.8);
    ctx.lineTo(8.5, -46.7);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#2c2017';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(13, -39.5);
    ctx.lineTo(13, -48.8);
    ctx.moveTo(8.5, -42.1);
    ctx.lineTo(17.5, -46.2);
    ctx.stroke();

    // Chaminé metálica
    ctx.fillStyle = '#3d4244';
    ctx.fillRect(-13, -84, 5.5, 16);
    ctx.fillStyle = '#5a6264';
    ctx.fillRect(-14.2, -85.5, 8, 2.5);

    // Telhado de zinco enferrujado e telhas texturizadas
    ctx.fillStyle = '#73513d';
    ctx.beginPath();
    ctx.moveTo(-34, -64);
    ctx.lineTo(0, -83);
    ctx.lineTo(0, -49);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#4e595c';
    ctx.beginPath();
    ctx.moveTo(0, -83);
    ctx.lineTo(34, -64);
    ctx.lineTo(0, -49);
    ctx.closePath();
    ctx.fill();

    // Manchas de ferrugem + vincos corrugados
    ctx.fillStyle = 'rgba(138, 72, 42, 0.42)';
    ctx.beginPath();
    ctx.moveTo(6, -74);
    ctx.lineTo(22, -66);
    ctx.lineTo(12, -58);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(18, 24, 26, 0.42)';
    ctx.lineWidth = 1;
    for (let i = 1; i <= 6; i++) {
      const t = i / 7;
      ctx.beginPath();
      ctx.moveTo(lerp(0, 34, t), lerp(-83, -64, t));
      ctx.lineTo(lerp(0, 34, t) - 11, lerp(-49, -64, t) + 3);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(lerp(0, -34, t), lerp(-83, -64, t));
      ctx.lineTo(lerp(0, -34, t) + 11, lerp(-49, -64, t) + 3);
      ctx.stroke();
    }

    ctx.strokeStyle = '#8a7e70';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, -83);
    ctx.lineTo(0, -49);
    ctx.stroke();

    // Folhagem densa do carvalho em 3 camadas (sombra -> médio -> pontas iluminadas)
    ctx.fillStyle = '#223322';
    ctx.beginPath();
    ctx.arc(-21, -83, 17, 0, Math.PI * 2);
    ctx.arc(19, -81, 16, 0, Math.PI * 2);
    ctx.arc(0, -93, 21, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#334b31';
    ctx.beginPath();
    ctx.arc(-13, -88, 11, 0, Math.PI * 2);
    ctx.arc(7, -93, 12, 0, Math.PI * 2);
    ctx.arc(15, -84, 9, 0, Math.PI * 2);
    ctx.fill();

    if (lighting.sunIntensity > 0.15) {
      ctx.fillStyle = `rgba(92, 126, 78, ${(0.38 * lighting.sunIntensity).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(lighting.sunDirX * 8, -98, 9, 0, Math.PI * 2);
      ctx.arc(lighting.sunDirX * 14 - 4, -89, 6.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Lampião pendurado na varanda
    ctx.strokeStyle = '#2b221a';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, -21);
    ctx.lineTo(0, -16);
    ctx.stroke();

    ctx.fillStyle = `rgba(255, 204, 108, ${(0.42 + lighting.warmGlow * 0.58).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(0, -15, 2.9, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _drawCampfire(ctx, x, y, elapsed, isSelected) {
    ctx.save();
    ctx.translate(x, y);

    if (isSelected) {
      ctx.strokeStyle = 'rgba(232, 178, 96, 0.88)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 0, 20, 10, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    const pulse = 0.88 + Math.sin(elapsed * 9.5) * 0.12;
    const emberGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, 24);
    emberGrad.addColorStop(0, `rgba(255, 130, 38, ${(0.42 * pulse).toFixed(2)})`);
    emberGrad.addColorStop(1, 'rgba(255, 110, 28, 0)');
    ctx.fillStyle = emberGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, 24, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const px = Math.cos(ang) * 11.5;
      const py = Math.sin(ang) * 5.8;
      ctx.fillStyle = '#484b47';
      ctx.beginPath();
      ctx.ellipse(px, py, 3.4, 2.1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6c7069';
      ctx.beginPath();
      ctx.ellipse(px - 0.6, py - 0.5, 1.8, 1.0, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = '#3d2616';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-7.5, 2.2);
    ctx.lineTo(7.5, -3.2);
    ctx.moveTo(-6.5, -3.2);
    ctx.lineTo(7.5, 2.2);
    ctx.stroke();

    const flicker = Math.sin(elapsed * 14) * 2.2;
    const sway = Math.cos(elapsed * 9) * 1.6;

    ctx.fillStyle = 'rgba(225, 86, 26, 0.9)';
    ctx.beginPath();
    ctx.moveTo(-6.5, 0);
    ctx.quadraticCurveTo(-5.5, -13, sway, -20 + flicker);
    ctx.quadraticCurveTo(6.5, -12, 6.5, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(248, 160, 48, 0.94)';
    ctx.beginPath();
    ctx.moveTo(-4.2, -0.5);
    ctx.quadraticCurveTo(-3, -10, sway * 0.65, -15 + flicker * 0.7);
    ctx.quadraticCurveTo(4, -9, 4.2, -0.5);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 232, 148, 0.95)';
    ctx.beginPath();
    ctx.moveTo(-2, -1);
    ctx.quadraticCurveTo(-1.2, -6, sway * 0.35, -9.5 + flicker * 0.45);
    ctx.quadraticCurveTo(1.8, -6, 2, -1);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  _drawDepot(ctx, x, y, lighting, sv, isSelected) {
    ctx.save();
    ctx.translate(x, y);

    if (isSelected) {
      ctx.strokeStyle = 'rgba(232, 178, 96, 0.88)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 2, 24, 12, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    this._drawAmbientOcclusion(ctx, 22, 11, 0.44);
    ctx.fillStyle = `rgba(5, 8, 7, ${sv.alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(sv.dx * 0.55, sv.dy * 0.45 + 3, 22, 10.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#6c5339';
    ctx.fillRect(-14, -10, 12, 11);
    ctx.strokeStyle = '#473422';
    ctx.lineWidth = 1;
    ctx.strokeRect(-14, -10, 12, 11);
    ctx.fillStyle = '#466775';
    ctx.fillRect(2, -9, 9, 10);

    ctx.strokeStyle = '#4a3828';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(-16, 2);
    ctx.lineTo(-16, -15);
    ctx.moveTo(16, 2);
    ctx.lineTo(16, -14);
    ctx.stroke();

    ctx.fillStyle = '#4f5e48';
    ctx.beginPath();
    ctx.moveTo(-19, -14);
    ctx.lineTo(0, -24);
    ctx.lineTo(19, -13);
    ctx.lineTo(0, -6);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#3d4937';
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(19, -13);
    ctx.lineTo(0, -6);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  _drawWatchpost(ctx, x, y, lighting, sv, elapsed, isSelected) {
    ctx.save();
    ctx.translate(x, y);

    if (isSelected) {
      ctx.strokeStyle = 'rgba(232, 178, 96, 0.88)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 2, 23, 11.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    this._drawAmbientOcclusion(ctx, 20, 9.5, 0.4);
    ctx.fillStyle = `rgba(5, 8, 7, ${sv.alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(sv.dx * 0.45, sv.dy * 0.4 + 2.5, 20, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#5c4632';
    ctx.lineWidth = 3;
    for (let i = -14; i <= 14; i += 7) {
      ctx.beginPath();
      ctx.moveTo(i, 3);
      ctx.lineTo(i + (i < 0 ? -3 : 3), -13);
      ctx.stroke();
    }

    ctx.fillStyle = '#6c4f41';
    ctx.beginPath();
    ctx.moveTo(-15, -3);
    ctx.lineTo(15, -7);
    ctx.lineTo(14, -1);
    ctx.lineTo(-16, 3);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#3f352d';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(12, 2);
    ctx.lineTo(12, -22);
    ctx.stroke();

    const pulse = 0.88 + Math.sin(elapsed * 5) * 0.12;
    if (lighting.warmGlow > 0.3) {
      const glow = ctx.createRadialGradient(12, -22, 1, 12, -22, 16);
      glow.addColorStop(0, `rgba(255, 200, 102, ${(0.55 * lighting.warmGlow * pulse).toFixed(2)})`);
      glow.addColorStop(1, 'rgba(255, 180, 70, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(12, -22, 16, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = `rgba(246, 194, 100, ${(0.35 + lighting.warmGlow * 0.65) * pulse})`;
    ctx.beginPath();
    ctx.arc(12, -22, 2.7, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  /**
   * Personagens Articulados e Proporcionais em perspectiva isométrica:
   * cabeça + boné/chapéu, tronco/jaqueta com contraste, braços e pernas animados,
   * mochila detalhada, sombra humana projetada direcional e arma/ferramenta nas mãos!
   */
  _drawSurvivor(ctx, x, y, surv, lighting, sv, elapsed, index, nearCampfire, isSelected) {
    ctx.save();
    ctx.translate(x, y);

    const isMoving = Math.hypot(surv.targetCol - surv.col, surv.targetRow - surv.row) > 0.12;
    const f = surv.facing || 1;
    const walkSin = isMoving ? Math.sin(surv.walkPhase) : 0;
    const walkBob = isMoving ? Math.abs(Math.cos(surv.walkPhase)) * 1.6 : 0;
    const breath = !isMoving ? Math.sin(elapsed * 2.4 + index * 1.3) * 0.45 : 0;
    const fireSway = !isMoving && nearCampfire ? Math.sin(elapsed * 1.6 + index) * 0.6 : 0;

    if (isSelected) {
      ctx.strokeStyle = '#e8b260';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 1, 13, 6.2, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 1. Ambient Occlusion nos pés + Sombra Humana Projetada Direcional
    this._drawAmbientOcclusion(ctx, 6.2, 2.8, 0.48);
    ctx.save();
    ctx.fillStyle = `rgba(4, 7, 6, ${(sv.alpha * 0.85).toFixed(2)})`;
    ctx.beginPath();
    ctx.moveTo(-3.2, 0.8);
    ctx.lineTo(3.2, 0.8);
    ctx.lineTo(sv.dx * 0.72 + 2.5, sv.dy * 0.55 + 1.2);
    ctx.lineTo(sv.dx * 0.72 - 2.5, sv.dy * 0.55 + 1.2);
    ctx.closePath();
    ctx.fill();
    // Cabeça da sombra projetada
    ctx.beginPath();
    ctx.ellipse(sv.dx * 0.78, sv.dy * 0.6 + 1.2, 3.2, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const hipY = -7.8 - walkBob;
    const shoulderY = -15.4 - walkBob - breath;

    // 2. Pernas articuladas (coxa -> canela -> bota)
    const legA = walkSin * 3.2;
    const legB = -walkSin * 3.2;

    const drawLeg = (hipX, strideX, isBack) => {
      const kneeX = hipX + strideX * 0.55;
      const kneeY = hipY + 4.0;
      const footX = hipX + strideX;
      const footY = 0.8 - Math.max(0, strideX * f * 0.28);

      ctx.strokeStyle = isBack ? '#202427' : '#2d3337';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(hipX, hipY);
      ctx.lineTo(kneeX, kneeY);
      ctx.lineTo(footX, footY);
      ctx.stroke();

      // Bota
      ctx.fillStyle = '#1b1714';
      ctx.beginPath();
      ctx.ellipse(footX + f * 0.8, footY, 2.0, 1.1, 0, 0, Math.PI * 2);
      ctx.fill();
    };
    drawLeg(-f * 1.5, legB, true);
    drawLeg(f * 1.5, legA, false);

    // 3. Braço traseiro articulado
    const armBackSwing = -walkSin * 2.6;
    ctx.strokeStyle = '#2d3230';
    ctx.lineWidth = 1.9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-f * 3.2 + fireSway * 0.3, shoulderY + 1.4);
    ctx.lineTo(-f * 3.6 + armBackSwing * 0.6 + fireSway * 0.3, shoulderY + 5.2);
    ctx.lineTo(-f * 2.8 + armBackSwing + fireSway * 0.3, shoulderY + 8.0);
    ctx.stroke();

    // 4. Mochila proporcional nas costas
    const hasTacticalPack = surv.equipment && surv.equipment.pack === 'tactical_pack';
    const packX = f > 0 ? (hasTacticalPack ? -7.2 : -6.0) : 2.2;
    ctx.fillStyle = hasTacticalPack ? '#3b4b39' : '#403429';
    ctx.fillRect(packX + fireSway * 0.3, shoulderY + 0.6, hasTacticalPack ? 4.8 : 3.7, hasTacticalPack ? 8.2 : 6.8);
    ctx.fillStyle = hasTacticalPack ? '#7b6b4c' : '#635340';
    ctx.fillRect(packX + 0.4 + fireSway * 0.3, shoulderY - 0.6, hasTacticalPack ? 4.0 : 2.9, 1.8);

    // 5. Tronco proporcional (jaqueta com ombros, contraste e cinto)
    ctx.fillStyle = surv.coatColor;
    ctx.beginPath();
    ctx.moveTo(-4.3 + fireSway * 0.4, shoulderY);
    ctx.lineTo(4.3 + fireSway * 0.4, shoulderY);
    ctx.lineTo(3.4 + fireSway * 0.3, hipY + 0.5);
    ctx.lineTo(-3.4 + fireSway * 0.3, hipY + 0.5);
    ctx.closePath();
    ctx.fill();

    // Contraste lateral da jaqueta + gola + cinto
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.fillRect(-f * 3.8 + fireSway * 0.35, shoulderY, 3.4, 7.6);
    ctx.fillStyle = '#25221f';
    ctx.fillRect(-3.4 + fireSway * 0.3, hipY - 1.1, 6.8, 1.5); // cinto
    ctx.fillStyle = '#33302c';
    ctx.fillRect(-2.6 + fireSway * 0.4, shoulderY - 0.4, 5.2, 1.7); // gola

    // Colete Improvisado (placa tática visível no tronco)
    if (surv.equipment && surv.equipment.armor === 'improvised_vest') {
      ctx.fillStyle = '#505b5e';
      ctx.fillRect(-3.2 + fireSway * 0.4, shoulderY + 1.4, 6.4, 5.4);
      ctx.strokeStyle = '#2c3336';
      ctx.lineWidth = 0.8;
      ctx.strokeRect(-3.2 + fireSway * 0.4, shoulderY + 1.4, 6.4, 5.4);
    }

    // 6. Pescoço, Cabeça e Chapéu/Boné/Gorro
    const headX = fireSway * 0.45;
    const headY = shoulderY - 3.3;
    ctx.fillStyle = '#b9977d';
    ctx.fillRect(headX - 1.1, shoulderY - 1.5, 2.2, 2.0);
    ctx.fillStyle = '#cfa98d';
    ctx.beginPath();
    ctx.arc(headX, headY, 3.0, 0, Math.PI * 2);
    ctx.fill();

    // Chapéu/boné diferenciado por profissão
    if (surv.profession === 'Guarda') {
      // Boné tático com aba
      ctx.fillStyle = '#2c3338';
      ctx.beginPath();
      ctx.arc(headX, headY - 0.8, 3.1, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(headX + (f > 0 ? 0 : -4.4), headY - 1.4, 4.4, 1.2);
    } else if (surv.profession === 'Construtor') {
      // Capacete / chapéu de aba rústico
      ctx.fillStyle = '#6f593b';
      ctx.beginPath();
      ctx.arc(headX, headY - 0.9, 3.2, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(headX - 4.2, headY - 1.3, 8.4, 1.2);
    } else {
      // Gorro / cabelo sombrio
      ctx.fillStyle = '#272320';
      ctx.beginPath();
      ctx.arc(headX, headY - 0.7, 3.1, Math.PI, Math.PI * 2);
      ctx.fill();
    }

    // 7. Braço frontal articulado + Arma / Ferramenta / Lanterna / Carga
    const armFrontSwing = walkSin * 2.8;
    const hasLantern = lighting.warmGlow > 0.32 && (surv.isGuard || isMoving);
    const handX = !isMoving && nearCampfire
      ? f * 5.6 + fireSway * 0.5
      : f * 3.8 + armFrontSwing * 0.75 + fireSway * 0.4;
    const handY = !isMoving && nearCampfire
      ? shoulderY + 4.4 + Math.sin(elapsed * 5.2 + index) * 0.45
      : shoulderY + 6.8;

    ctx.strokeStyle = surv.coatColor;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(f * 3.0 + fireSway * 0.4, shoulderY + 1.4);
    ctx.lineTo((f * 3.4 + handX) * 0.5, shoulderY + 4.6);
    ctx.lineTo(handX, handY);
    ctx.stroke();

    // Mão
    ctx.fillStyle = '#cfa98d';
    ctx.beginPath();
    ctx.arc(handX, handY, 1.15, 0, Math.PI * 2);
    ctx.fill();

    // Arma ou Ferramenta visível na mão
    const eqWeapon = surv.equipment ? surv.equipment.weapon : null;
    if (eqWeapon === 'compound_bow') {
      ctx.strokeStyle = '#b48d59';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(handX + f * 1.4, handY - 1.2, 5.2, f > 0 ? -1.2 : 1.9, f > 0 ? 1.2 : 4.4);
      ctx.stroke();
    } else if (eqWeapon === 'hunting_rifle' || surv.profession === 'Guarda') {
      ctx.strokeStyle = '#33383b';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(handX - f * 2.5, handY + 1.2);
      ctx.lineTo(handX + f * 6.5, handY - 2.6);
      ctx.stroke();
    } else if (surv.profession === 'Construtor' && !surv.carrying) {
      // Martelo na mão
      ctx.strokeStyle = '#735336';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(handX, handY);
      ctx.lineTo(handX + f * 3.6, handY - 3.6);
      ctx.stroke();
      ctx.fillStyle = '#6c7478';
      ctx.fillRect(handX + f * 3.0 - 1.5, handY - 5.2, 3.2, 2.0);
    } else if (surv.profession === 'Médico' && !surv.carrying) {
      // Bolsa médica discreta
      ctx.fillStyle = '#8b8a82';
      ctx.fillRect(handX - 2, handY, 4.2, 3.6);
      ctx.fillStyle = '#b84848';
      ctx.fillRect(handX - 0.5, handY + 1.1, 1.2, 1.4);
    }

    if (hasLantern) {
      const lx = handX + f * 2.0;
      const ly = handY - 0.6;
      const haloGrad = ctx.createRadialGradient(lx, ly, 1, lx, ly, 16);
      haloGrad.addColorStop(0, `rgba(255, 220, 132, ${(0.68 * lighting.warmGlow).toFixed(2)})`);
      haloGrad.addColorStop(0.45, `rgba(245, 175, 82, ${(0.24 * lighting.warmGlow).toFixed(2)})`);
      haloGrad.addColorStop(1, 'rgba(245, 175, 82, 0)');
      ctx.fillStyle = haloGrad;
      ctx.beginPath();
      ctx.arc(lx, ly, 16, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgba(255, 238, 178, ${lighting.warmGlow.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(lx, ly, 2.0, 0, Math.PI * 2);
      ctx.fill();
    } else if (surv.carrying) {
      ctx.fillStyle = surv.carrying.color || '#c99b68';
      ctx.fillRect(handX - 2.2, handY - 2, 4.8, 3.8);
      ctx.strokeStyle = '#2b2219';
      ctx.lineWidth = 0.7;
      ctx.strokeRect(handX - 2.2, handY - 2, 4.8, 3.8);
    }

    ctx.restore();
  }

  _updateAndDrawParticles(ctx, world, dt, speed, lighting, elapsed) {
    const campfire = world.structures.find((s) => s.kind === 'campfire');
    const firePos = campfire ? gridToWorld(campfire.col, campfire.row) : { x: 0, y: 0 };
    const hq = world.structures.find((s) => s.kind === 'treehouse');
    const hqPos = hq
      ? gridToWorld(hq.col + (hq.width - 1) * 0.5, hq.row + (hq.height - 1) * 0.5)
      : { x: 0, y: 0 };

    const simDt = dt * (speed === 0 ? 0.2 : speed);

    for (const p of this.particles) {
      if (p.kind === 'smoke') {
        p.life += simDt * 0.42;
        if (p.life >= 1) {
          p.life = 0;
          p.x = firePos.x + (Math.random() - 0.5) * 6;
          p.y = firePos.y - 16;
          p.vx = 4 + Math.random() * 6;
          p.vy = -(13 + Math.random() * 11);
        } else {
          p.x += (p.vx + Math.sin(elapsed * 2 + p.seed) * 3) * simDt;
          p.y += p.vy * simDt;
        }
        const alpha = Math.sin(p.life * Math.PI) * 0.24;
        ctx.fillStyle = `rgba(178, 182, 176, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.65 + p.life * 1.5), 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'spark') {
        p.life += simDt * 0.85;
        if (p.life >= 1) {
          p.life = 0;
          p.x = firePos.x + (Math.random() - 0.5) * 8;
          p.y = firePos.y - 8;
          p.vx = (Math.random() - 0.5) * 14 + 3;
          p.vy = -(22 + Math.random() * 24);
        } else {
          p.x += (p.vx + Math.sin(elapsed * 8 + p.seed) * 6) * simDt;
          p.y += p.vy * simDt;
        }
        const alpha = (1 - p.life) * (0.55 + lighting.warmGlow * 0.45);
        ctx.fillStyle = `rgba(255, 196, 86, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1 - p.life * 0.4), 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'chimney') {
        p.life += simDt * 0.34;
        if (p.life >= 1) {
          p.life = 0;
          p.x = hqPos.x - 10 + (Math.random() - 0.5) * 3;
          p.y = hqPos.y - 86;
          p.vx = 5 + Math.random() * 4;
          p.vy = -(8 + Math.random() * 6);
        } else {
          p.x += p.vx * simDt;
          p.y += p.vy * simDt;
        }
        const alpha = Math.sin(p.life * Math.PI) * (0.14 + lighting.warmGlow * 0.12);
        ctx.fillStyle = `rgba(190, 194, 188, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.7 + p.life * 1.4), 0, Math.PI * 2);
        ctx.fill();
      } else {
        p.life += simDt * 0.18;
        if (p.life >= 1) {
          p.life = 0;
          p.x = firePos.x + (Math.random() - 0.5) * 520;
          p.y = firePos.y + (Math.random() - 0.5) * 260;
        } else {
          p.x += p.vx * simDt;
          p.y += p.vy * simDt;
        }
        const pulse = Math.sin(p.life * Math.PI);
        if (lighting.warmGlow > 0.5) {
          ctx.fillStyle = `rgba(235, 192, 102, ${(pulse * 0.36).toFixed(3)})`;
        } else {
          ctx.fillStyle = `rgba(210, 215, 200, ${(pulse * 0.14).toFixed(3)})`;
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  _drawFogOfWar(ctx, elapsed, darkness, viewMinX, viewMaxX, viewMinY, viewMaxY) {
    ctx.drawImage(
      this.fogCache.canvas,
      this.fogCache.minX,
      this.fogCache.minY,
      this.fogCache.w,
      this.fogCache.h
    );

    const mistBoost = 1 + darkness * 0.42;
    for (const wisp of this.mistWisps) {
      const dx = Math.sin(elapsed * wisp.speed + wisp.phase) * 24;
      const dy = Math.cos(elapsed * wisp.speed * 0.68 + wisp.phase) * 9;
      const cx = wisp.baseX + dx;
      const cy = wisp.baseY + dy;

      if (cx + wisp.rx < viewMinX || cx - wisp.rx > viewMaxX || cy + wisp.ry < viewMinY || cy - wisp.ry > viewMaxY) {
        continue;
      }

      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, wisp.ry / wisp.rx);
      const grad = ctx.createRadialGradient(0, 0, wisp.rx * 0.1, 0, 0, wisp.rx);
      grad.addColorStop(0, `rgba(26, 38, 42, ${(wisp.alpha * mistBoost).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(12, 18, 20, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, wisp.rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  _drawLightingOverlay(ctx, world, camera, lighting, elapsed) {
    if (lighting.darkness <= 0.03) return;

    const lctx = this.lightCtx;
    const lw = this.lightCanvas.width;
    const lh = this.lightCanvas.height;
    const scaleX = lw / this.width;
    const scaleY = lh / this.height;

    lctx.save();
    lctx.clearRect(0, 0, lw, lh);

    lctx.fillStyle = `rgba(${lighting.tint.r}, ${lighting.tint.g}, ${lighting.tint.b}, ${lighting.darkness.toFixed(3)})`;
    lctx.fillRect(0, 0, lw, lh);

    if (lighting.warmGlow > 0.15) {
      lctx.globalCompositeOperation = 'destination-out';

      const punchLight = (worldX, worldY, radiusWorld, strength) => {
        const sx = ((worldX - camera.x) * camera.zoom + this.width * 0.5) * scaleX;
        const sy = ((worldY - camera.y) * camera.zoom + this.height * 0.5) * scaleY;
        const r = radiusWorld * camera.zoom * scaleX;
        if (sx + r < 0 || sx - r > lw || sy + r < 0 || sy - r > lh) return;

        const grad = lctx.createRadialGradient(sx, sy, r * 0.08, sx, sy, r);
        grad.addColorStop(0, `rgba(0, 0, 0, ${(strength * lighting.warmGlow).toFixed(3)})`);
        grad.addColorStop(0.55, `rgba(0, 0, 0, ${(strength * 0.45 * lighting.warmGlow).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        lctx.fillStyle = grad;
        lctx.beginPath();
        lctx.arc(sx, sy, r, 0, Math.PI * 2);
        lctx.fill();
      };

      const fireFlicker = 0.94 + Math.sin(elapsed * 11) * 0.06;
      for (const s of world.structures) {
        if (!s.lightRadius) continue;
        const pos = gridToWorld(s.col + (s.width - 1) * 0.5, s.row + (s.height - 1) * 0.5);
        const radius = s.kind === 'campfire' ? s.lightRadius * fireFlicker : s.lightRadius;
        const offsetY = s.kind === 'treehouse' ? -30 : -6;
        punchLight(pos.x, pos.y + offsetY, radius, s.kind === 'campfire' ? 0.96 : 0.88);
      }

      for (const surv of world.survivors) {
        if (surv.onExpedition) continue;
        const isMoving = Math.hypot(surv.targetCol - surv.col, surv.targetRow - surv.row) > 0.12;
        if (!surv.isGuard && !isMoving) continue;
        const pos = gridToWorld(surv.col, surv.row);
        punchLight(pos.x + surv.facing * 6, pos.y - 10, surv.isGuard ? 76 : 54, surv.isGuard ? 0.8 : 0.58);
      }
    }

    lctx.restore();

    ctx.drawImage(this.lightCanvas, 0, 0, this.width, this.height);

    if (lighting.warmGlow > 0.2) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const s of world.structures) {
        if (
          s.kind !== 'campfire' &&
          s.kind !== 'treehouse' &&
          s.kind !== 'watchtower' &&
          s.kind !== 'infirmary' &&
          s.kind !== 'bunkhouse'
        ) {
          continue;
        }
        const pos = gridToWorld(s.col + (s.width - 1) * 0.5, s.row + (s.height - 1) * 0.5);
        const sx = (pos.x - camera.x) * camera.zoom + this.width * 0.5;
        const offsetY = s.kind === 'treehouse' ? 32 : s.kind === 'watchtower' ? 42 : 10;
        const sy = (pos.y - offsetY - camera.y) * camera.zoom + this.height * 0.5;
        const r = (s.kind === 'campfire' ? 110 : s.kind === 'treehouse' ? 130 : 84) * camera.zoom;

        const grad = ctx.createRadialGradient(sx, sy, 2, sx, sy, r);
        grad.addColorStop(0, `rgba(242, 152, 58, ${(0.23 * lighting.warmGlow).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(242, 152, 58, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  _buildWallLookup(world, placement) {
    const set = new Set();
    for (const s of world.structures) {
      if (s.kind === 'wall' || s.kind === 'gate') {
        set.add(`${s.col},${s.row}`);
      }
    }
    if (
      placement &&
      placement.blueprint &&
      (placement.blueprint.kind === 'wall' || placement.blueprint.kind === 'gate') &&
      placement.cells
    ) {
      for (const cell of placement.cells) {
        if (cell.valid) set.add(`${cell.col},${cell.row}`);
      }
    }
    return set;
  }

  _getWallConnections(wallLookup, col, row) {
    return {
      ne: wallLookup.has(`${col},${row - 1}`),
      se: wallLookup.has(`${col + 1},${row}`),
      sw: wallLookup.has(`${col},${row + 1}`),
      nw: wallLookup.has(`${col - 1},${row}`),
    };
  }

  _drawStructureByKind(ctx, kind, x, y, lighting, sv, elapsed, isSelected, integrity = 100, conns = null) {
    switch (kind) {
      case 'treehouse':
        return this._drawTreehouse(ctx, x, y, lighting, sv, elapsed, isSelected);
      case 'campfire':
        return this._drawCampfire(ctx, x, y, elapsed, isSelected);
      case 'depot':
        return this._drawDepot(ctx, x, y, lighting, sv, isSelected);
      case 'watchpost':
        return this._drawWatchpost(ctx, x, y, lighting, sv, elapsed, isSelected);
      case 'wall':
        return this._drawWall(ctx, x, y, sv, isSelected, conns);
      case 'gate':
        return this._drawGate(ctx, x, y, lighting, sv, elapsed, isSelected, conns);
      case 'watchtower':
        return this._drawWatchtower(ctx, x, y, lighting, sv, elapsed, isSelected);
      case 'garden':
        return this._drawGarden(ctx, x, y, isSelected);
      case 'rain_collector':
        return this._drawRainCollector(ctx, x, y, sv, elapsed, isSelected);
      case 'workshop':
        return this._drawWorkshop(ctx, x, y, lighting, sv, isSelected);
      case 'infirmary':
        return this._drawInfirmary(ctx, x, y, lighting, sv, isSelected);
      case 'bunkhouse':
        return this._drawBunkhouse(ctx, x, y, lighting, sv, elapsed, isSelected);
      case 'spike_trap':
        return this._drawSpikeTrap(ctx, x, y, isSelected, integrity);
      case 'scrap_mine':
        return this._drawScrapMine(ctx, x, y, elapsed, isSelected, integrity);
      default:
        return this._drawDepot(ctx, x, y, lighting, sv, isSelected);
    }
  }

  _drawRangeCircle(ctx, x, y, rangeTiles, strokeColor) {
    const rx = rangeTiles * TILE_WIDTH * 0.5;
    const ry = rangeTiles * TILE_HEIGHT * 0.5;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = strokeColor.replace(/[\d.]+\)$/, '0.09)');
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  _drawIntegrityBar(ctx, x, y, ratio) {
    const clamped = clamp(ratio, 0, 1);
    const w = 28;
    const h = 4;
    ctx.save();
    ctx.fillStyle = 'rgba(10, 13, 14, 0.8)';
    ctx.fillRect(x - w * 0.5 - 1, y - 1, w + 2, h + 2);
    ctx.fillStyle = clamped > 0.6 ? '#7da86f' : clamped > 0.35 ? '#d89b48' : '#c94c4c';
    ctx.fillRect(x - w * 0.5, y, w * clamped, h);
    ctx.restore();
  }

  _drawPlacementPreview(ctx, x, y, blueprint, valid, lighting, elapsed, conns = null) {
    const hw = TILE_WIDTH * 0.5;
    const hh = TILE_HEIGHT * 0.5;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x, y - hh);
    ctx.lineTo(x + hw, y);
    ctx.lineTo(x, y + hh);
    ctx.lineTo(x - hw, y);
    ctx.closePath();

    ctx.fillStyle = valid ? 'rgba(92, 188, 108, 0.34)' : 'rgba(214, 72, 72, 0.38)';
    ctx.fill();
    ctx.strokeStyle = valid ? '#7ee08e' : '#f07171';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.globalAlpha = valid ? 0.78 : 0.45;
    const sv = { dx: lighting.shadowDx, dy: lighting.shadowDy, alpha: 0.2 };
    this._drawStructureByKind(ctx, blueprint.kind, x, y, lighting, sv, elapsed, false, 100, conns);
    ctx.restore();
  }

  _drawDustBursts(ctx, dustBursts) {
    if (!dustBursts || dustBursts.length === 0) return;
    ctx.save();
    for (const d of dustBursts) {
      const t = clamp(d.life / d.duration, 0, 1);
      const alpha = (1 - t) * 0.52;
      ctx.fillStyle = `rgba(176, 158, 130, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.size * (0.7 + t * 1.1), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawStructureAlerts(ctx, world, state, elapsed) {
    const activeSurvs = world.survivors.filter((u) => !u.onExpedition);
    const hasCollector = activeSurvs.some((u) => u.profession === 'Coletor');
    const hasBuilder = activeSurvs.some((u) => u.profession === 'Construtor');
    const hasMedic = activeSurvs.some((u) => u.profession === 'Médico');
    const noAmmo = (state.resources.ammo || 0) <= 0;
    const pulse = 0.72 + Math.sin(elapsed * 4.5) * 0.25;

    ctx.save();
    ctx.font = '800 9.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';

    for (const s of world.structures) {
      let label = null;
      let isDanger = false;

      if ((s.kind === 'watchtower' || s.kind === 'watchpost') && noAmmo) {
        label = 'SEM MUNIÇÃO';
        isDanger = true;
      } else if ((s.kind === 'garden' || s.kind === 'rain_collector') && !hasCollector) {
        label = 'SEM TRABALHADOR';
      } else if (s.kind === 'workshop' && !hasBuilder) {
        label = 'SEM TRABALHADOR';
      } else if (s.kind === 'infirmary' && !hasMedic) {
        label = 'SEM TRABALHADOR';
      }

      if (!label) continue;

      const pos = gridToWorld(s.col + (s.width - 1) * 0.5, s.row + (s.height - 1) * 0.5);
      const yOffset = s.kind === 'watchtower' ? -64 : -38;
      const w = ctx.measureText(label).width + 10;

      ctx.globalAlpha = pulse;
      ctx.fillStyle = isDanger ? 'rgba(168, 38, 38, 0.88)' : 'rgba(138, 92, 28, 0.88)';
      ctx.fillRect(pos.x - w * 0.5, pos.y + yOffset - 10, w, 14);
      ctx.fillStyle = '#f8efe2';
      ctx.fillText(label, pos.x, pos.y + yOffset);
    }
    ctx.restore();
  }

  _drawFloatingTexts(ctx, floatingTexts) {
    if (!floatingTexts || floatingTexts.length === 0) return;
    ctx.save();
    ctx.font = '700 11px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    for (const ft of floatingTexts) {
      const t = ft.life / ft.duration;
      const alpha = t < 0.15 ? t / 0.15 : 1 - (t - 0.15) / 0.85;
      ctx.globalAlpha = clamp(alpha, 0, 1);
      ctx.fillStyle = 'rgba(8, 11, 12, 0.82)';
      ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.restore();
  }

  /**
   * Muralha com Auto-Tiling Isométrico (retas, cantos 90°, junções em T e cruz sem vãos)
   */
  _drawWall(ctx, x, y, sv, isSelected, conns) {
    ctx.save();
    ctx.translate(x, y);
    if (isSelected) {
      ctx.strokeStyle = 'rgba(232, 178, 96, 0.88)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 2, 23, 11, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    this._drawAmbientOcclusion(ctx, 20, 9.5, 0.44);
    ctx.fillStyle = `rgba(5, 8, 7, ${sv.alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(sv.dx * 0.45, sv.dy * 0.4 + 2.5, 20, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    const c = conns || { ne: false, se: false, sw: false, nw: false };
    const hasAny = c.ne || c.se || c.sw || c.nw;

    // Helper: desenha um segmento contínuo de paliçada do centro (0,0) até (tx,ty)
    const drawSegment = (tx, ty) => {
      const steps = 4;
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        const px = tx * t;
        const py = ty * t;
        const h = 19 + (i % 2) * 1.6;
        ctx.fillStyle = i % 2 === 0 ? '#5e442f' : '#4d3725';
        ctx.beginPath();
        ctx.moveTo(px - 2.6, py + 2);
        ctx.lineTo(px - 2.6, py - h + 4);
        ctx.lineTo(px, py - h);
        ctx.lineTo(px + 2.6, py - h + 4);
        ctx.lineTo(px + 2.6, py + 2);
        ctx.closePath();
        ctx.fill();
      }
      // Travessa dupla conectando as estacas
      ctx.strokeStyle = '#382618';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(0, -7);
      ctx.lineTo(tx, ty - 7);
      ctx.stroke();

      ctx.strokeStyle = '#75593f';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(tx, ty - 8);
      ctx.stroke();
    };

    // Desenha segmentos traseiros primeiro (NE, NW), depois pilar central, depois frontais (SE, SW)
    if (c.ne) drawSegment(17.5, -8.8);
    if (c.nw) drawSegment(-17.5, -8.8);

    if (!hasAny) {
      // Muralha isolada (segmento padrão)
      for (let i = -14; i <= 14; i += 4.6) {
        const h = 18.5 + (Math.abs(Math.round(i)) % 3);
        ctx.fillStyle = Math.round(i) % 2 === 0 ? '#5c432e' : '#4d3725';
        ctx.beginPath();
        ctx.moveTo(i - 2.3, 3);
        ctx.lineTo(i - 2.3, -h + 4);
        ctx.lineTo(i, -h);
        ctx.lineTo(i + 2.3, -h + 4);
        ctx.lineTo(i + 2.3, 3);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#3b291b';
      ctx.fillRect(-17, -8, 34, 3.2);
      ctx.fillStyle = '#6e543b';
      ctx.fillRect(-17, -9, 34, 1.5);
    } else {
      // Poste de canto/junção central reforçado
      ctx.fillStyle = '#473221';
      ctx.beginPath();
      ctx.moveTo(-3.6, 3);
      ctx.lineTo(-3.6, -21);
      ctx.lineTo(0, -24);
      ctx.lineTo(3.6, -21);
      ctx.lineTo(3.6, 3);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#6a4e36';
      ctx.fillRect(-3.6, -20, 3.4, 22);
    }

    if (c.se) drawSegment(17.5, 8.8);
    if (c.sw) drawSegment(-17.5, 8.8);

    ctx.restore();
  }

  _drawGate(ctx, x, y, lighting, sv, elapsed, isSelected, conns) {
    ctx.save();
    ctx.translate(x, y);
    if (isSelected) {
      ctx.strokeStyle = 'rgba(232, 178, 96, 0.88)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 2, 25, 12, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    this._drawAmbientOcclusion(ctx, 23, 10, 0.46);
    ctx.fillStyle = `rgba(5, 8, 7, ${sv.alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(sv.dx * 0.55, sv.dy * 0.45 + 3, 24, 10.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Conectores laterais às muralhas adjacentes (elimina qualquer vão entre Portão e Muralha)
    if (conns) {
      ctx.strokeStyle = '#5a422d';
      ctx.lineWidth = 5;
      if (conns.ne) { ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(18, -19); ctx.stroke(); }
      if (conns.nw) { ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(-18, -19); ctx.stroke(); }
      if (conns.se) { ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(18, -1); ctx.stroke(); }
      if (conns.sw) { ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(-18, -1); ctx.stroke(); }
    }

    ctx.fillStyle = '#4a3524';
    ctx.fillRect(-20, -24, 6, 28);
    ctx.fillRect(14, -24, 6, 28);
    ctx.fillStyle = '#5f4936';
    ctx.fillRect(-14, -19, 13.5, 22);
    ctx.fillRect(0.5, -19, 13.5, 22);
    ctx.fillStyle = '#535d5f';
    ctx.fillRect(-12, -16, 10, 8);
    ctx.fillRect(2, -16, 10, 8);
    ctx.fillStyle = '#3c2b1d';
    ctx.fillRect(-22, -27, 44, 5);

    const pulse = 0.9 + Math.sin(elapsed * 6) * 0.1;
    ctx.fillStyle = `rgba(250, 194, 98, ${(0.35 + lighting.warmGlow * 0.65) * pulse})`;
    ctx.beginPath();
    ctx.arc(0, -22, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawWatchtower(ctx, x, y, lighting, sv, elapsed, isSelected) {
    ctx.save();
    ctx.translate(x, y);
    if (isSelected) {
      ctx.strokeStyle = 'rgba(232, 178, 96, 0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 2, 24, 12, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    this._drawAmbientOcclusion(ctx, 20, 9.5, 0.44);
    ctx.fillStyle = `rgba(5, 8, 7, ${sv.alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(sv.dx * 1.1, sv.dy * 0.8 + 3, 25, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#4c3827';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-13, 3);
    ctx.lineTo(-9, -30);
    ctx.moveTo(13, 3);
    ctx.lineTo(9, -30);
    ctx.moveTo(-5, 6);
    ctx.lineTo(-4, -28);
    ctx.moveTo(5, 6);
    ctx.lineTo(4, -28);
    ctx.stroke();

    ctx.strokeStyle = '#644b34';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-12, -2);
    ctx.lineTo(10, -22);
    ctx.moveTo(12, -2);
    ctx.lineTo(-10, -22);
    ctx.stroke();

    ctx.fillStyle = '#6c5137';
    ctx.beginPath();
    ctx.moveTo(0, -37);
    ctx.lineTo(16, -29);
    ctx.lineTo(0, -22);
    ctx.lineTo(-16, -29);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#543e2a';
    ctx.fillRect(-14, -39, 28, 8);
    ctx.strokeStyle = '#3b2b1d';
    ctx.lineWidth = 1;
    ctx.strokeRect(-14, -39, 28, 8);

    ctx.strokeStyle = '#473424';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-12, -39);
    ctx.lineTo(-12, -50);
    ctx.moveTo(12, -39);
    ctx.lineTo(12, -48);
    ctx.stroke();

    ctx.fillStyle = '#535e60';
    ctx.beginPath();
    ctx.moveTo(-16, -49);
    ctx.lineTo(0, -56);
    ctx.lineTo(16, -48);
    ctx.lineTo(0, -43);
    ctx.closePath();
    ctx.fill();

    const flicker = 0.92 + Math.sin(elapsed * 8) * 0.08;
    ctx.fillStyle = `rgba(255, 212, 120, ${(0.4 + lighting.warmGlow * 0.6) * flicker})`;
    ctx.beginPath();
    ctx.arc(0, -42, 3.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawGarden(ctx, x, y, isSelected) {
    ctx.save();
    ctx.translate(x, y);
    if (isSelected) {
      ctx.strokeStyle = 'rgba(232, 178, 96, 0.88)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 1, 26, 13, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    this._drawAmbientOcclusion(ctx, 25, 12.5, 0.36);

    ctx.fillStyle = '#59412b';
    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.lineTo(24, -1);
    ctx.lineTo(0, 11);
    ctx.lineTo(-24, -1);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#36271b';
    ctx.beginPath();
    ctx.moveTo(0, -10.5);
    ctx.lineTo(20, -1);
    ctx.lineTo(0, 8.5);
    ctx.lineTo(-20, -1);
    ctx.closePath();
    ctx.fill();

    const plants = [[-9, -2], [-3, -5], [3, -2], [9, -5], [-6, 2], [0, -1], [6, 2], [0, 4]];
    for (const [px, py] of plants) {
      ctx.fillStyle = '#436939';
      ctx.beginPath();
      ctx.arc(px, py - 2, 3.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#659454';
      ctx.beginPath();
      ctx.arc(px - 0.8, py - 3, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawRainCollector(ctx, x, y, sv, elapsed, isSelected) {
    ctx.save();
    ctx.translate(x, y);
    if (isSelected) {
      ctx.strokeStyle = 'rgba(232, 178, 96, 0.88)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 2, 22, 11, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    this._drawAmbientOcclusion(ctx, 19, 9.5, 0.4);
    ctx.fillStyle = `rgba(5, 8, 7, ${sv.alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(sv.dx * 0.45, sv.dy * 0.4 + 2.5, 19, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    for (const bx of [-7, 6]) {
      ctx.fillStyle = '#3f6270';
      ctx.fillRect(bx - 5, -10, 10, 12);
      ctx.fillStyle = '#537f91';
      ctx.beginPath();
      ctx.ellipse(bx, -10, 5, 2.4, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = '#56412d';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-15, 2);
    ctx.lineTo(-15, -20);
    ctx.moveTo(15, 2);
    ctx.lineTo(15, -20);
    ctx.stroke();

    ctx.fillStyle = '#546468';
    ctx.beginPath();
    ctx.moveTo(-17, -20);
    ctx.lineTo(0, -26);
    ctx.lineTo(17, -20);
    ctx.lineTo(0, -13);
    ctx.closePath();
    ctx.fill();

    const shimmer = 0.55 + Math.sin(elapsed * 3.5) * 0.15;
    ctx.fillStyle = `rgba(116, 178, 204, ${shimmer.toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(0, -18.5, 6, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawWorkshop(ctx, x, y, lighting, sv, isSelected) {
    ctx.save();
    ctx.translate(x, y);
    if (isSelected) {
      ctx.strokeStyle = 'rgba(232, 178, 96, 0.88)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 2, 25, 12.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    this._drawAmbientOcclusion(ctx, 22, 11, 0.44);
    ctx.fillStyle = `rgba(5, 8, 7, ${sv.alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(sv.dx * 0.6, sv.dy * 0.48 + 3, 23, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#6b5138';
    ctx.fillRect(-15, -11, 20, 10);
    ctx.fillStyle = '#4f5759';
    ctx.fillRect(6, -8, 8, 9);

    ctx.strokeStyle = '#3d3025';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-17, 2);
    ctx.lineTo(-17, -21);
    ctx.moveTo(17, 2);
    ctx.lineTo(17, -19);
    ctx.stroke();

    ctx.fillStyle = '#685042';
    ctx.beginPath();
    ctx.moveTo(-21, -20);
    ctx.lineTo(0, -30);
    ctx.lineTo(21, -19);
    ctx.lineTo(0, -12);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#4e585a';
    ctx.beginPath();
    ctx.moveTo(0, -30);
    ctx.lineTo(21, -19);
    ctx.lineTo(0, -12);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = `rgba(255, 202, 110, ${(0.35 + lighting.warmGlow * 0.65).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(-4, -15, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawInfirmary(ctx, x, y, lighting, sv, isSelected) {
    ctx.save();
    ctx.translate(x, y);
    if (isSelected) {
      ctx.strokeStyle = 'rgba(232, 178, 96, 0.88)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 2, 26, 13, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    this._drawAmbientOcclusion(ctx, 23, 11.5, 0.44);
    ctx.fillStyle = `rgba(5, 8, 7, ${sv.alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(sv.dx * 0.6, sv.dy * 0.48 + 3, 24, 11.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#8b8a80';
    ctx.beginPath();
    ctx.moveTo(-19, -2);
    ctx.lineTo(0, 7);
    ctx.lineTo(0, -16);
    ctx.lineTo(-19, -23);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#6d6e66';
    ctx.beginPath();
    ctx.moveTo(19, -2);
    ctx.lineTo(0, 7);
    ctx.lineTo(0, -16);
    ctx.lineTo(19, -23);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#9c9b90';
    ctx.beginPath();
    ctx.moveTo(-21, -22);
    ctx.lineTo(0, -33);
    ctx.lineTo(21, -22);
    ctx.lineTo(0, -14);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#b54646';
    ctx.fillRect(-1.8, -27.5, 3.6, 9);
    ctx.fillRect(-4.8, -24.5, 9.6, 3);

    ctx.fillStyle = `rgba(246, 198, 120, ${(0.22 + lighting.warmGlow * 0.72).toFixed(2)})`;
    ctx.beginPath();
    ctx.moveTo(6, 3);
    ctx.lineTo(13, 0);
    ctx.lineTo(13, -11);
    ctx.lineTo(6, -8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  _drawBunkhouse(ctx, x, y, lighting, sv, elapsed, isSelected) {
    ctx.save();
    ctx.translate(x, y);
    if (isSelected) {
      ctx.strokeStyle = 'rgba(232, 178, 96, 0.88)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 2, 26, 13, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    this._drawAmbientOcclusion(ctx, 24, 12, 0.46);
    ctx.fillStyle = `rgba(5, 8, 7, ${sv.alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(sv.dx * 0.65, sv.dy * 0.5 + 3, 25, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#5e4937';
    ctx.beginPath();
    ctx.moveTo(-20, -2);
    ctx.lineTo(0, 8);
    ctx.lineTo(0, -15);
    ctx.lineTo(-20, -24);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#443528';
    ctx.beginPath();
    ctx.moveTo(20, -2);
    ctx.lineTo(0, 8);
    ctx.lineTo(0, -15);
    ctx.lineTo(20, -24);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#525c5e';
    ctx.beginPath();
    ctx.moveTo(-23, -23);
    ctx.lineTo(0, -35);
    ctx.lineTo(23, -23);
    ctx.lineTo(0, -13);
    ctx.closePath();
    ctx.fill();

    const flicker = 0.92 + Math.sin(elapsed * 6) * 0.08;
    ctx.fillStyle = `rgba(248, 186, 88, ${(0.2 + lighting.warmGlow * 0.8) * flicker})`;
    ctx.fillRect(-13, -12, 5, 5);
    ctx.fillRect(7, -11, 5, 5);
    ctx.restore();
  }

  _drawSpikeTrap(ctx, x, y, isSelected, integrity) {
    ctx.save();
    ctx.translate(x, y);
    if (isSelected) {
      ctx.strokeStyle = 'rgba(232, 178, 96, 0.88)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 1, 20, 10, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    this._drawAmbientOcclusion(ctx, 15, 7, 0.45);
    const active = integrity > 0;
    for (const [sx, sy] of [[-10, 1], [-4, -3], [2, 2], [8, -2], [-2, 4], [5, 3]]) {
      ctx.strokeStyle = active ? '#6f5136' : '#4a3a2b';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + (active ? 2.5 : 5), sy - (active ? 10 : 3));
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawScrapMine(ctx, x, y, elapsed, isSelected, integrity) {
    ctx.save();
    ctx.translate(x, y);
    if (isSelected) {
      ctx.strokeStyle = 'rgba(232, 178, 96, 0.88)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 1, 18, 9, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (integrity <= 0) {
      ctx.fillStyle = 'rgba(18, 15, 14, 0.85)';
      ctx.beginPath();
      ctx.ellipse(0, 1, 13, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }
    ctx.fillStyle = '#484f51';
    ctx.beginPath();
    ctx.ellipse(0, 1, 10, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6c5142';
    ctx.beginPath();
    ctx.ellipse(0, -0.5, 7, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
    const blink = 0.45 + Math.abs(Math.sin(elapsed * 4.5)) * 0.55;
    ctx.fillStyle = `rgba(235, 72, 62, ${blink.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(0, -1, 2.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawEnemy(ctx, x, y, enemy, sv, elapsed) {
    ctx.save();
    ctx.translate(x, y);
    const s = enemy.size || 1.0;
    const f = enemy.facing || 1;
    const walkSin = Math.sin(enemy.walkPhase);
    const bob = Math.abs(walkSin) * (enemy.kind === 'runner' ? 2.4 : 1.4);

    // AO + sombra direcional
    this._drawAmbientOcclusion(ctx, 6.5 * s, 3 * s, 0.44);
    ctx.fillStyle = `rgba(5, 7, 6, ${(sv.alpha * 0.85).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(sv.dx * 0.45, sv.dy * 0.35 + 1.5, 7.5 * s, 3.4 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pernas articuladas
    ctx.strokeStyle = '#1e2220';
    ctx.lineWidth = 2.1 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-1.8 * s, -6.5 * s);
    ctx.lineTo(-2.2 * s - walkSin * 2.2 * s, 0.8);
    ctx.moveTo(1.8 * s, -6.5 * s);
    ctx.lineTo(2.2 * s + walkSin * 2.2 * s, 0.8);
    ctx.stroke();

    // Tronco curvado/inclinado
    const lean = enemy.kind === 'runner' ? f * 2.4 : f * 0.8;
    ctx.fillStyle = enemy.color;
    ctx.beginPath();
    ctx.moveTo(-4.4 * s + lean, -14.8 * s - bob);
    ctx.lineTo(4.4 * s + lean, -14.8 * s - bob);
    ctx.lineTo(3.4 * s, -6.2 * s - bob);
    ctx.lineTo(-3.4 * s, -6.2 * s - bob);
    ctx.closePath();
    ctx.fill();

    // Braços estendidos à frente
    ctx.strokeStyle = enemy.color;
    ctx.lineWidth = 1.9 * s;
    ctx.beginPath();
    ctx.moveTo(f * 3 * s + lean, -13 * s - bob);
    ctx.lineTo(f * 7.2 * s + lean, -10.2 * s - bob + walkSin * 1.2);
    ctx.stroke();

    if (enemy.kind === 'spitter') {
      const pulse = 0.72 + Math.sin(elapsed * 7) * 0.25;
      ctx.fillStyle = `rgba(128, 224, 96, ${pulse.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(-f * 3.8, -11.8 - bob, 3.3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = enemy.kind === 'brute' ? '#635c5c' : '#7b8473';
    ctx.beginPath();
    ctx.arc(lean * 1.25, -17.4 * s - bob, 3.1 * s, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = enemy.kind === 'spitter' ? '#a6ff7a' : '#e05b52';
    ctx.beginPath();
    ctx.arc(lean * 1.25 + f * 1.5, -17.6 * s - bob, 0.9, 0, Math.PI * 2);
    ctx.fill();

    if (enemy.hp < enemy.maxHp) {
      const ratio = clamp(enemy.hp / enemy.maxHp, 0, 1);
      const bw = 18 * s;
      ctx.fillStyle = 'rgba(10, 12, 12, 0.8)';
      ctx.fillRect(-bw * 0.5, -24 * s - bob, bw, 3);
      ctx.fillStyle = '#d9534f';
      ctx.fillRect(-bw * 0.5, -24 * s - bob, bw * ratio, 3);
    }
    ctx.restore();
  }

  _drawGuardDog(ctx, x, y, dog, sv, elapsed, isSelected) {
    ctx.save();
    ctx.translate(x, y);
    if (isSelected) {
      ctx.strokeStyle = '#e8b260';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 1, 13, 6.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    const bob = Math.abs(Math.sin(dog.walkPhase)) * 1.3;
    const f = dog.facing || 1;

    this._drawAmbientOcclusion(ctx, 7, 3.2, 0.4);
    ctx.fillStyle = `rgba(5, 8, 7, ${(sv.alpha * 0.8).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(sv.dx * 0.3, sv.dy * 0.25 + 1.4, 8, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#3c2e22';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-4, -3);
    ctx.lineTo(-4.5, 1);
    ctx.moveTo(4, -3);
    ctx.lineTo(4.5, 1);
    ctx.stroke();

    ctx.fillStyle = '#6c523b';
    ctx.beginPath();
    ctx.ellipse(0, -5.5 - bob, 7, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#3a2c21';
    ctx.beginPath();
    ctx.ellipse(-f * 1, -6.8 - bob, 5, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#5c4430';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-f * 6.5, -6 - bob);
    ctx.lineTo(-f * 10, -9 - bob + Math.sin(elapsed * 10) * 1.4);
    ctx.stroke();

    ctx.fillStyle = '#755940';
    ctx.beginPath();
    ctx.arc(f * 6.5, -9 - bob, 3.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#382a20';
    ctx.beginPath();
    ctx.moveTo(f * 5.5, -11.5 - bob);
    ctx.lineTo(f * 6.2, -15 - bob);
    ctx.lineTo(f * 7.8, -11.5 - bob);
    ctx.closePath();
    ctx.fill();

    if (dog.alertActive) {
      const waveT = (elapsed * 1.6) % 1;
      ctx.strokeStyle = `rgba(242, 184, 102, ${(1 - waveT) * 0.7})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(f * 9, -9 - bob, 4 + waveT * 12, -0.7, 0.7);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawProjectilesAndExplosions(ctx, world) {
    if (world.projectiles) {
      for (const p of world.projectiles) {
        const a = gridToWorld(p.fromCol, p.fromRow);
        const b = gridToWorld(p.toCol, p.toRow);
        const px = lerp(a.x, b.x, p.progress);
        const py = lerp(a.y - 12, b.y - 10, p.progress);

        if (p.kind === 'bullet') {
          const prevX = lerp(a.x, b.x, Math.max(0, p.progress - 0.16));
          const prevY = lerp(a.y - 12, b.y - 10, Math.max(0, p.progress - 0.16));
          ctx.strokeStyle = '#ffdf88';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(prevX, prevY);
          ctx.lineTo(px, py);
          ctx.stroke();
        } else if (p.kind === 'arrow') {
          const prevX = lerp(a.x, b.x, Math.max(0, p.progress - 0.14));
          const prevY = lerp(a.y - 12, b.y - 10, Math.max(0, p.progress - 0.14));
          ctx.strokeStyle = '#d4b483';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(prevX, prevY);
          ctx.lineTo(px, py);
          ctx.stroke();
        } else if (p.kind === 'acid') {
          ctx.fillStyle = '#8ef066';
          ctx.beginPath();
          ctx.arc(px, py, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    if (world.explosions) {
      for (const ex of world.explosions) {
        const t = clamp(ex.life / ex.duration, 0, 1);
        const r = ex.radius * (0.25 + t * 0.95);
        const alpha = 1 - t;

        const grad = ctx.createRadialGradient(ex.x, ex.y, 2, ex.x, ex.y, r);
        grad.addColorStop(0, `rgba(255, 224, 130, ${(alpha * 0.85).toFixed(2)})`);
        grad.addColorStop(0.55, `rgba(235, 108, 38, ${(alpha * 0.55).toFixed(2)})`);
        grad.addColorStop(1, 'rgba(200, 60, 20, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(ex.x, ex.y, r, r * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  _drawWaveAlertBeacons(ctx, world, dirs, elapsed, isRedMoon) {
    const pulse = 0.55 + Math.sin(elapsed * 5.5) * 0.35;
    for (const dir of dirs) {
      const col = world.center + dir.dCol * 5.6;
      const row = world.center + dir.dRow * 5.6;
      const pos = gridToWorld(col, row);

      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.strokeStyle = isRedMoon
        ? `rgba(245, 72, 72, ${pulse.toFixed(2)})`
        : `rgba(238, 152, 68, ${pulse.toFixed(2)})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 22, 11, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.font = '800 10px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = isRedMoon ? '#ff7373' : '#f2b866';
      ctx.fillText(`⚠ ${dir.label.toUpperCase()}`, 0, -14);
      ctx.restore();
    }
  }

  _drawVignette(ctx, darkness) {
    if (!this.vignetteCanvas) return;
    ctx.save();
    ctx.globalAlpha = 0.26 + darkness * 0.34;
    ctx.drawImage(this.vignetteCanvas, 0, 0, this.width, this.height);
    ctx.restore();
  }
}


  // ===== src/ui.js =====


const SUN_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>`;
const MOON_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`;
const TWILIGHT_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 10V3M4.93 10.93l1.41 1.41M17.66 12.34l1.41-1.41M2 18h20M7 18a5 5 0 0 1 10 0"/></svg>`;

const BUILDING_ICONS = {
  wall: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V8l2-3 2 3v12M10 20V7l2-3 2 3v13M16 20V8l2-3 2 3v12M3 13h18"/></svg>`,
  gate: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 20V5h18v15M8 5v15M16 5v15M12 9v11M8 12h8"/></svg>`,
  watchtower: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M5 7l7-4 7 4M7 7v4h10V7M8 11l-2 10M16 11l2 10M7.5 16h9"/></svg>`,
  garden: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17h18v3H3zM7 17v-5c0-2 2-4 5-4 0 3-2 5-5 5M17 17v-4c0-2-1.5-3.5-4-3.5"/></svg>`,
  rain_collector: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6l8 4 8-4M6 10v10h12V10M12 13c0 0-2.5 2.5-2.5 4a2.5 2.5 0 0 0 5 0c0-1.5-2.5-4-2.5-4z"/></svg>`,
  workshop: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11h18v3H3zM6 14v6M18 14v6M9 11V7l3-3 3 3v4"/></svg>`,
  infirmary: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19l2-10 7-4 7 4 2 10H3zM12 10v6M9 13h6"/></svg>`,
  bunkhouse: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-6 9 6v9H3v-9zM9 20v-6h6v6"/></svg>`,
  spike_trap: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19l3-12 3 12M10 19l2.5-14L15 19M15 19l2.5-11L20 19M3 19h18"/></svg>`,
  scrap_mine: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="15" rx="8" ry="4"/><circle cx="12" cy="13" r="2"/><path d="M12 5v4M7 7l2 2M17 7l-2 2"/></svg>`,
};

const RESOURCE_LABELS = {
  wood: 'Madeira',
  scrap: 'Sucata',
  food: 'Comida',
  water: 'Água',
  ammo: 'Munição',
  meds: 'Remédios',
};
function canAfford(resources, cost) {
  if (!cost) return true;
  for (const [k, v] of Object.entries(cost)) {
    if ((resources[k] || 0) < v) return false;
  }
  return true;
}

function formatCostShort(cost) {
  if (!cost) return '';
  return Object.entries(cost)
    .map(([k, v]) => `${v} ${RESOURCE_LABELS[k] || k}`)
    .join(' · ');
}

const MANUAL_CHAPTERS = {
  resources: [
    {
      title: 'Comida e Água',
      text: 'Sobreviventes consomem Comida e Água periodicamente. Construa Hortas (Comida) e Coletores de Chuva (Água) — Coletores aceleram a produção e levam suprimentos extras ao Depósito.',
    },
    {
      title: 'Madeira, Sucata e Munição',
      text: 'Madeira e Sucata erguem estruturas, muralhas e equipamentos. A Oficina converte Madeira + Sucata em Munição e Peças continuamente.',
    },
    {
      title: 'Remédios e Enfermaria',
      text: 'Ferimentos de combate ou acidentes exigem uma Enfermaria abastecida com Remédios e operada por um Médico.',
    },
    {
      title: 'Moral da Colônia (%)',
      text: 'Reflete fome, descanso, saúde, alojamentos e o impacto das Leis assinadas. Mantenha a fogueira acesa e evite acumular leis impopulares.',
    },
  ],
  building: [
    {
      title: 'Estruturas Essenciais',
      text: 'Alojamento amplia o limite de população (+4) e acelera o descanso. Depósito centraliza entregas. Oficina desbloqueia equipamentos individuais.',
    },
    {
      title: 'Defesa e Reparo',
      text: 'Muralhas de Madeira, Portões Reforçados, Torres de Vigia e Armadilhas podem ser reparados ao tocar na estrutura danificada. Construtores também fazem manutenção automática.',
    },
    {
      title: 'Árvore Tecnológica (Pesquisa)',
      text: 'Dividida em Defesa (Muralhas de Metal, Holofotes, Armadilhas), Sobrevivência (Estufa Hidropônica, Purificador) e Armamento (Munição Perfurante, Torres Automáticas). Construtores e Médicos aceleram a pesquisa.',
    },
  ],
  combat: [
    {
      title: 'Classes de Infectados',
      text: 'Errantes atacam em grupo. Corredores flanqueiam muralhas danificadas. Brutos têm alta resistência e esmagam portões. Cuspidores atacam Guardas à distância com ácido.',
    },
    {
      title: 'Guardas, Torres e Munição',
      text: 'Guardas nas Torres disparam usando Munição do estoque (ou flechas silenciosas sem custo com Arco Composto). Se a munição zerar, entram em combate corpo a corpo.',
    },
    {
      title: 'Armadilhas e Cão de Guarda (Koda)',
      text: 'Estacas ferem e desaceleram; Minas de Sucata explodem em área e podem ser rearmadas. Koda patrulha o perímetro e late ao entardecer marcando no mapa de onde a próxima horda surgirá.',
    },
    {
      title: 'Lua Vermelha (A cada 5 dias)',
      text: 'Avisada 24h antes no relógio. Na noite do Dia 5, 10, 15..., uma horda massiva ataca de múltiplas direções simultaneamente.',
    },
  ],
  expeditions: [
    {
      title: 'Mapa Regional e Esquadrões',
      text: 'Selecione até 4 sobreviventes equipados (e opcionalmente Koda) para saquear locais como Hospital, Delegacia, Supermercado, Comboio Militar e Usina.',
    },
    {
      title: 'Encontros Táticos e Equipamentos',
      text: 'Escolha entre Furtivo (favorece Arco Composto e Koda), Forçar Passagem (favorece Rifle e Guardas), Emboscada ou Recuar. Mochilas Táticas ampliam o saque e Coletes reduzem ferimentos.',
    },
    {
      title: 'Livro de Leis (A cada 3 dias)',
      text: 'Assine decretos permanentes com prós e contras reais (como Racionamento Severo, Turnos Dobrados ou Quarentena Rígida) para moldar sua estratégia.',
    },
  ],
};

const TUTORIAL_STEPS = [
  {
    id: 'camera',
    title: 'PASSO 1/5 · CÂMERA',
    text: 'Arraste com 1 dedo para mover o mapa e use 2 dedos (pinça) para dar zoom.',
    highlightSelector: null,
  },
  {
    id: 'food_water',
    title: 'PASSO 2/5 · SOBREVIVÊNCIA',
    text: 'Construa uma Horta ou Coletor de Chuva pelo botão Construir antes do anoitecer.',
    highlightSelector: '#btn-build',
  },
  {
    id: 'team',
    title: 'PASSO 3/5 · GESTÃO DE EQUIPE',
    text: 'Toque em qualquer sobrevivente na clareira para inspecionar e atribuir sua função.',
    highlightSelector: null,
  },
  {
    id: 'defense',
    title: 'PASSO 4/5 · DEFESA',
    text: 'Posicione uma Muralha de Madeira ou Torre de Vigia antes da primeira noite.',
    highlightSelector: '#btn-build',
  },
  {
    id: 'time',
    title: 'PASSO 5/5 · CONTROLE DO TEMPO',
    text: 'Use 1x, 2x ou Pausa tática na barra inferior para planejar suas ações.',
    highlightSelector: '.speed-controls',
  },
];
class GameUI {
  constructor(callbacks) {
    this.callbacks = callbacks;

    this.el = {
      wood: document.getElementById('res-wood'),
      scrap: document.getElementById('res-scrap'),
      food: document.getElementById('res-food'),
      water: document.getElementById('res-water'),
      ammo: document.getElementById('res-ammo'),
      meds: document.getElementById('res-meds'),
      morale: document.getElementById('res-morale'),
      pop: document.getElementById('res-pop'),

      phaseIndicator: document.getElementById('phase-indicator'),
      phaseIcon: document.getElementById('phase-icon'),
      dayCount: document.getElementById('day-count'),
      clockTime: document.getElementById('clock-time'),
      redMoonAlert: document.getElementById('red-moon-alert'),
      phaseLabel: document.getElementById('phase-label'),
      cycleMarker: document.getElementById('cycle-marker'),

      speedBtns: Array.from(document.querySelectorAll('.speed-btn[data-speed]')),
      audioMenuBtn: document.getElementById('btn-audio-menu'),
      pauseModal: document.getElementById('pause-modal'),
      pauseClose: document.getElementById('btn-pause-close'),
      pauseResume: document.getElementById('btn-pause-resume'),
      sliderSfx: document.getElementById('slider-sfx'),
      sliderAmb: document.getElementById('slider-amb'),
      sfxVolVal: document.getElementById('sfx-vol-val'),
      ambVolVal: document.getElementById('amb-vol-val'),
      saveSlotsList: document.getElementById('save-slots-list'),
      exportSaveBtn: document.getElementById('btn-export-save'),
      importSaveBtn: document.getElementById('btn-import-save'),
      importSaveInput: document.getElementById('input-import-save'),
      saveFeedback: document.getElementById('save-feedback'),
      toggleTutorial: document.getElementById('toggle-tutorial'),
      pauseManualBtn: document.getElementById('btn-pause-manual'),
      pauseMainMenuBtn: document.getElementById('btn-pause-mainmenu'),

      mainMenu: document.getElementById('main-menu'),
      menuMainButtons: document.getElementById('menu-main-buttons'),
      menuDiffPanel: document.getElementById('menu-difficulty-panel'),
      menuContinueBtn: document.getElementById('btn-menu-continue'),
      menuContinueMeta: document.getElementById('menu-continue-meta'),
      menuNewBtn: document.getElementById('btn-menu-new'),
      menuSlotsBtn: document.getElementById('btn-menu-slots'),
      menuManualBtn: document.getElementById('btn-menu-manual'),
      menuSettingsBtn: document.getElementById('btn-menu-settings'),
      diffBackBtn: document.getElementById('btn-diff-back'),
      diffCards: Array.from(document.querySelectorAll('.diff-card')),
      startNewGameBtn: document.getElementById('btn-start-new-game'),

      manualModal: document.getElementById('manual-modal'),
      manualClose: document.getElementById('btn-manual-close'),
      manualTabs: Array.from(document.querySelectorAll('.manual-tab')),
      manualBody: document.getElementById('manual-body'),

      dangerEdgeAlert: document.getElementById('danger-edge-alert'),
      guideToast: document.getElementById('guide-toast'),
      guideStep: document.getElementById('guide-step'),
      guideText: document.getElementById('guide-text'),
      guideProgressFill: document.getElementById('guide-progress-fill'),
      guideNext: document.getElementById('btn-guide-next'),
      guideClose: document.getElementById('btn-guide-close'),

      centerBtn: document.getElementById('btn-center'),
      buildBtn: document.getElementById('btn-build'),
      researchBtn: document.getElementById('btn-research'),
      lawsBtn: document.getElementById('btn-laws'),
      mapBtn: document.getElementById('btn-map'),
      lawNotifyDot: document.getElementById('law-notify-dot'),
      mapNotifyDot: document.getElementById('map-notify-dot'),

      eventModal: document.getElementById('event-modal'),
      eventBadge: document.getElementById('event-badge'),
      eventTitle: document.getElementById('event-title'),
      eventText: document.getElementById('event-text'),
      eventChoices: document.getElementById('event-choices'),

      buildSheet: document.getElementById('build-sheet'),
      buildGrid: document.getElementById('build-grid'),
      sheetClose: document.getElementById('btn-sheet-close'),

      strategySheet: document.getElementById('strategy-sheet'),
      strategyBody: document.getElementById('strategy-body'),
      strategyClose: document.getElementById('btn-strategy-close'),
      strategyTabs: Array.from(document.querySelectorAll('.strat-tab')),

      placementBar: document.getElementById('placement-bar'),
      placementName: document.getElementById('placement-name'),
      placementHint: document.getElementById('placement-hint'),
      placeConfirm: document.getElementById('btn-place-confirm'),
      placeCancel: document.getElementById('btn-place-cancel'),

      selCard: document.getElementById('selection-card'),
      selBadge: document.getElementById('sel-badge'),
      selTitle: document.getElementById('sel-title'),
      selSubtitle: document.getElementById('sel-subtitle'),
      selDesc: document.getElementById('sel-desc'),
      selBars: document.getElementById('sel-bars'),
      selStats: document.getElementById('sel-stats'),
      selActions: document.getElementById('sel-actions'),
      selClose: document.getElementById('sel-close'),

      gestureHint: document.getElementById('gesture-hint'),
    };

    this.lastPhaseKey = null;
    this.lastClockText = '';
    this.lastDay = -1;
    this.sheetOpen = false;
    this.strategyOpen = false;
    this.activeStrategyTab = 'research';

    this.buildCardRefs = [];
    this.activeSelectionKey = null;
    this.selectionRefs = null;
    this.researchProgressFill = null;
    this.researchProgressVal = null;
    this.expeditionProgressFill = null;
    this.expeditionProgressVal = null;
    this.planningLocationId = null;
    this.selectedSquadIds = [];
    this.includeDogInSquad = false;
    this.activeModalKey = null;

    this._initBuildCatalog();

    for (const btn of this.el.speedBtns) {
      btn.addEventListener('click', () => {
        callbacks.onSpeedChange(Number(btn.dataset.speed));
      });
    }

    this.el.centerBtn.addEventListener('click', () => callbacks.onCenterCamera());
    this.el.selClose.addEventListener('click', () => callbacks.onClearSelection());

    this.el.buildBtn.addEventListener('click', () => {
      if (this.sheetOpen) callbacks.onCloseBuildSheet();
      else callbacks.onOpenBuildSheet();
    });
    this.el.sheetClose.addEventListener('click', () => callbacks.onCloseBuildSheet());

    this.el.researchBtn.addEventListener('click', () => callbacks.onOpenStrategy('research'));
    this.el.lawsBtn.addEventListener('click', () => callbacks.onOpenStrategy('laws'));
    this.el.mapBtn.addEventListener('click', () => callbacks.onOpenStrategy('map'));
    this.el.strategyClose.addEventListener('click', () => callbacks.onCloseStrategy());

    for (const tab of this.el.strategyTabs) {
      tab.addEventListener('click', () => {
        this.activeStrategyTab = tab.dataset.tab;
        callbacks.onSwitchStrategyTab(this.activeStrategyTab);
      });
    }

    // Gesto de deslizar para baixo nos Bottom Sheets para fechar
    const attachSwipeClose = (el, onClose) => {
      let startY = null;
      el.addEventListener('pointerdown', (e) => {
        if (e.target.closest('button')) return;
        startY = e.clientY;
      });
      el.addEventListener('pointerup', (e) => {
        if (startY !== null && e.clientY - startY > 55) onClose();
        startY = null;
      });
    };
    attachSwipeClose(this.el.buildSheet, () => callbacks.onCloseBuildSheet());
    attachSwipeClose(this.el.strategySheet, () => callbacks.onCloseStrategy());

    this.el.placeConfirm.addEventListener('click', () => callbacks.onConfirmPlacement());
    this.el.placeCancel.addEventListener('click', () => callbacks.onCancelPlacement());

    // Menu de Pausa e Volumes
    if (this.el.audioMenuBtn) {
      this.el.audioMenuBtn.addEventListener('click', () => callbacks.onOpenPauseMenu());
    }
    if (this.el.pauseClose) {
      this.el.pauseClose.addEventListener('click', () => callbacks.onClosePauseMenu());
    }
    if (this.el.pauseResume) {
      this.el.pauseResume.addEventListener('click', () => callbacks.onClosePauseMenu());
    }
    if (this.el.sliderSfx) {
      this.el.sliderSfx.addEventListener('input', () => {
        const val = Number(this.el.sliderSfx.value);
        this.el.sfxVolVal.textContent = `${val}%`;
        callbacks.onSfxVolumeChange(val / 100);
      });
    }
    if (this.el.sliderAmb) {
      this.el.sliderAmb.addEventListener('input', () => {
        const val = Number(this.el.sliderAmb.value);
        this.el.ambVolVal.textContent = `${val}%`;
        callbacks.onAmbVolumeChange(val / 100);
      });
    }
    if (this.el.exportSaveBtn) {
      this.el.exportSaveBtn.addEventListener('click', () => callbacks.onExportSave());
    }
    if (this.el.importSaveBtn && this.el.importSaveInput) {
      this.el.importSaveBtn.addEventListener('click', () => this.el.importSaveInput.click());
      this.el.importSaveInput.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          callbacks.onImportSave(String(reader.result || ''));
          this.el.importSaveInput.value = '';
        };
        reader.readAsText(file);
      });
    }

    // Menu Principal
    this.selectedDifficulty = 'survivor';
    if (this.el.menuContinueBtn) {
      this.el.menuContinueBtn.addEventListener('click', () => callbacks.onMenuContinue());
    }
    if (this.el.menuNewBtn) {
      this.el.menuNewBtn.addEventListener('click', () => {
        this.el.menuMainButtons.classList.add('hidden');
        this.el.menuDiffPanel.classList.remove('hidden');
      });
    }
    if (this.el.diffBackBtn) {
      this.el.diffBackBtn.addEventListener('click', () => {
        this.el.menuDiffPanel.classList.add('hidden');
        this.el.menuMainButtons.classList.remove('hidden');
      });
    }
    for (const card of this.el.diffCards) {
      card.addEventListener('click', () => {
        this.selectedDifficulty = card.dataset.diff;
        for (const c of this.el.diffCards) {
          c.classList.toggle('active', c === card);
        }
      });
    }
    if (this.el.startNewGameBtn) {
      this.el.startNewGameBtn.addEventListener('click', () => {
        this.el.menuDiffPanel.classList.add('hidden');
        this.el.menuMainButtons.classList.remove('hidden');
        callbacks.onStartNewGame(this.selectedDifficulty);
      });
    }
    if (this.el.menuSlotsBtn) {
      this.el.menuSlotsBtn.addEventListener('click', () => callbacks.onOpenPauseMenu());
    }
    if (this.el.menuSettingsBtn) {
      this.el.menuSettingsBtn.addEventListener('click', () => callbacks.onOpenPauseMenu());
    }
    if (this.el.menuManualBtn) {
      this.el.menuManualBtn.addEventListener('click', () => this.setManualOpen(true, 'resources'));
    }

    // Manual de Sobrevivência
    if (this.el.manualClose) {
      this.el.manualClose.addEventListener('click', () => this.setManualOpen(false));
    }
    for (const tab of this.el.manualTabs) {
      tab.addEventListener('click', () => this.renderManualTab(tab.dataset.manual));
    }
    if (this.el.pauseManualBtn) {
      this.el.pauseManualBtn.addEventListener('click', () => this.setManualOpen(true, 'resources'));
    }
    if (this.el.pauseMainMenuBtn) {
      this.el.pauseMainMenuBtn.addEventListener('click', () => callbacks.onReturnToMainMenu());
    }
    if (this.el.toggleTutorial) {
      this.el.toggleTutorial.addEventListener('change', () => {
        callbacks.onToggleTutorialSetting(this.el.toggleTutorial.checked);
      });
    }

    // Tutorial Interativo (5 passos práticos no Dia 1)
    this.tutorialActive = false;
    this.tutorialIndex = 0;

    if (this.el.guideNext) {
      this.el.guideNext.addEventListener('click', () => {
        if (callbacks.onUiClick) callbacks.onUiClick();
        this.advanceTutorial();
      });
    }
    if (this.el.guideClose) {
      this.el.guideClose.addEventListener('click', () => {
        if (callbacks.onUiClick) callbacks.onUiClick();
        this.dismissGuide();
      });
    }
  }

  _initBuildCatalog() {
    this.el.buildGrid.innerHTML = '';
    this.buildCardRefs = [];

    for (const bp of BUILDING_CATALOG) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'build-item';
      btn.dataset.kind = bp.kind;

      const top = document.createElement('div');
      top.className = 'build-item-top';
      top.innerHTML = `
        <span class="build-icon-box">${BUILDING_ICONS[bp.kind] || ''}</span>
        <div>
          <div class="build-name">${bp.name}</div>
          <div class="build-cat">${bp.category}</div>
        </div>
      `;

      const costsDiv = document.createElement('div');
      costsDiv.className = 'build-costs';
      const chipRefs = [];
      for (const [k, v] of Object.entries(bp.cost)) {
        const chip = document.createElement('span');
        chip.className = 'cost-chip';
        chip.textContent = `${v} ${RESOURCE_LABELS[k] || k}`;
        costsDiv.appendChild(chip);
        chipRefs.push({ key: k, amount: v, el: chip });
      }

      btn.appendChild(top);
      btn.appendChild(costsDiv);
      btn.addEventListener('click', () => {
        this.callbacks.onSelectBlueprint(bp);
      });

      this.el.buildGrid.appendChild(btn);
      this.buildCardRefs.push({ bp, btn, chipRefs });
    }
  }

  _syncBuildAffordability(resources) {
    for (const ref of this.buildCardRefs) {
      const affordable = canAfford(resources, ref.bp.cost);
      ref.btn.classList.toggle('unaffordable', !affordable);
      for (const chip of ref.chipRefs) {
        chip.el.classList.toggle('missing', (resources[chip.key] || 0) < chip.amount);
      }
    }
  }

  hideGestureHint() {
    if (this.el.gestureHint) {
      this.el.gestureHint.classList.add('fade-out');
    }
  }

  updateResources(res) {
    this.el.wood.textContent = res.wood;
    this.el.scrap.textContent = res.scrap;
    this.el.food.textContent = res.food;
    this.el.water.textContent = res.water;
    this.el.ammo.textContent = res.ammo;
    this.el.meds.textContent = res.meds;
    this.el.morale.textContent = `${res.morale}%`;
    this.el.pop.textContent = `${res.population}/${res.maxPopulation}`;

    if (this.sheetOpen) {
      this._syncBuildAffordability(res);
    }
  }

  updateLawIndicator(canSignLaw) {
    if (this.el.lawNotifyDot) {
      this.el.lawNotifyDot.classList.toggle('hidden', !canSignLaw);
    }
  }

  updateMapIndicator(hasPendingEncounter) {
    if (this.el.mapNotifyDot) {
      this.el.mapNotifyDot.classList.toggle('hidden', !hasPendingEncounter);
    }
  }

  setPauseMenuOpen(open, summaries = null, activeSlot = 1) {
    if (this.el.pauseModal) {
      this.el.pauseModal.classList.toggle('hidden', !open);
    }
    if (open && summaries) {
      this.renderSaveSlots(summaries, activeSlot);
    }
  }

  renderSaveSlots(summaries, activeSlot) {
    if (!this.el.saveSlotsList) return;
    this.el.saveSlotsList.innerHTML = '';

    for (const s of summaries) {
      const row = document.createElement('div');
      row.className = `save-slot-row ${s.slot === activeSlot ? 'active-slot' : ''}`;

      const meta = document.createElement('div');
      meta.className = 'save-slot-meta';
      const detail = s.empty
        ? 'Vazio'
        : `Dia ${s.day} · Grupo ${s.population}/${s.maxPopulation}`;
      meta.innerHTML = `<strong>Slot ${s.slot}${s.slot === activeSlot ? ' (Ativo)' : ''}</strong><span>${detail}</span>`;

      const btns = document.createElement('div');
      btns.className = 'save-slot-btns';

      const saveBtn = document.createElement('button');
      saveBtn.type = 'button';
      saveBtn.className = 'gear-mini-btn';
      saveBtn.textContent = 'Salvar';
      saveBtn.addEventListener('click', () => this.callbacks.onSaveSlot(s.slot));

      const loadBtn = document.createElement('button');
      loadBtn.type = 'button';
      loadBtn.className = 'gear-mini-btn unequip';
      loadBtn.textContent = 'Carregar';
      loadBtn.disabled = s.empty;
      loadBtn.addEventListener('click', () => this.callbacks.onLoadSlot(s.slot));

      btns.appendChild(saveBtn);
      btns.appendChild(loadBtn);
      row.appendChild(meta);
      row.appendChild(btns);
      this.el.saveSlotsList.appendChild(row);
    }
  }

  setSaveFeedback(msg) {
    if (this.el.saveFeedback) {
      this.el.saveFeedback.textContent = msg;
    }
  }

  setDangerEdgeActive(active) {
    if (this.el.dangerEdgeAlert) {
      this.el.dangerEdgeAlert.classList.toggle('hidden', !active);
    }
  }

  setMainMenuOpen(open, continueSummary = null) {
    document.body.classList.toggle('in-main-menu', open);
    if (this.el.mainMenu) {
      this.el.mainMenu.classList.toggle('hidden', !open);
    }
    if (open) {
      this.el.menuDiffPanel.classList.add('hidden');
      this.el.menuMainButtons.classList.remove('hidden');
      if (this.el.menuContinueBtn) {
        const hasSave = Boolean(continueSummary && !continueSummary.empty);
        this.el.menuContinueBtn.classList.toggle('hidden', !hasSave);
        if (hasSave && this.el.menuContinueMeta) {
          this.el.menuContinueMeta.textContent = `Dia ${continueSummary.day} · Grupo ${continueSummary.population}/${continueSummary.maxPopulation}`;
        }
      }
    }
  }

  setTutorialSettingChecked(enabled) {
    if (this.el.toggleTutorial) {
      this.el.toggleTutorial.checked = Boolean(enabled);
    }
  }

  setManualOpen(open, tab = 'resources') {
    if (!this.el.manualModal) return;
    this.el.manualModal.classList.toggle('hidden', !open);
    if (open) {
      this.renderManualTab(tab);
    }
  }

  renderManualTab(tabKey) {
    for (const t of this.el.manualTabs) {
      const active = t.dataset.manual === tabKey;
      t.classList.toggle('active', active);
      t.setAttribute('aria-selected', active ? 'true' : 'false');
    }
    const sections = MANUAL_CHAPTERS[tabKey] || MANUAL_CHAPTERS.resources;
    this.el.manualBody.innerHTML = sections
      .map(
        (sec) => `
          <div class="manual-section">
            <h3>${sec.title}</h3>
            <p>${sec.text}</p>
          </div>
        `
      )
      .join('');
  }

  _clearTutorialHighlight() {
    for (const el of document.querySelectorAll('.tutorial-highlight')) {
      el.classList.remove('tutorial-highlight');
    }
  }

  startTutorial() {
    this.hideGestureHint();
    this.tutorialActive = true;
    this.tutorialIndex = 0;
    this._renderTutorialStep();
  }

  _renderTutorialStep() {
    this._clearTutorialHighlight();
    if (!this.tutorialActive || this.tutorialIndex >= TUTORIAL_STEPS.length) {
      this.dismissGuide();
      return;
    }

    const step = TUTORIAL_STEPS[this.tutorialIndex];
    if (this.el.guideToast) this.el.guideToast.classList.remove('hidden');
    if (this.el.guideStep) this.el.guideStep.textContent = step.title;
    if (this.el.guideText) this.el.guideText.textContent = step.text;
    if (this.el.guideProgressFill) {
      const pct = Math.round(((this.tutorialIndex + 1) / TUTORIAL_STEPS.length) * 100);
      this.el.guideProgressFill.style.width = `${pct}%`;
    }
    if (this.el.guideNext) {
      this.el.guideNext.textContent =
        this.tutorialIndex === TUTORIAL_STEPS.length - 1 ? 'Concluir' : 'Avançar';
    }
    if (step.highlightSelector) {
      const target = document.querySelector(step.highlightSelector);
      if (target) target.classList.add('tutorial-highlight');
    }
  }

  completeTutorialStep(stepId) {
    if (!this.tutorialActive) return;
    const current = TUTORIAL_STEPS[this.tutorialIndex];
    if (current && current.id === stepId) {
      this.advanceTutorial();
    }
  }

  advanceTutorial() {
    if (!this.tutorialActive) return;
    this.tutorialIndex += 1;
    this._renderTutorialStep();
  }

  dismissGuide() {
    this.tutorialActive = false;
    this._clearTutorialHighlight();
    if (this.el.guideToast) {
      this.el.guideToast.classList.add('hidden');
    }
  }

  syncGuideVisibility(day) {
    if (this.tutorialActive && day > 2) {
      this.dismissGuide();
    }
  }

  updateSpeedButtons(speed) {
    for (const btn of this.el.speedBtns) {
      const active = Number(btn.dataset.speed) === speed;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    }
  }

  updateClock(day, dayFraction) {
    const phase = getDayPhase(dayFraction);
    const clockText = formatClock(dayFraction);

    if (day !== this.lastDay) {
      this.lastDay = day;
      this.el.dayCount.textContent = `DIA ${day}`;
      if (this.el.redMoonAlert) {
        if (isRedMoonDay(day)) {
          this.el.redMoonAlert.textContent = 'LUA VERMELHA';
          this.el.redMoonAlert.classList.remove('hidden');
        } else if (isRedMoonTomorrow(day)) {
          this.el.redMoonAlert.textContent = 'LUA VERM. 24H';
          this.el.redMoonAlert.classList.remove('hidden');
        } else {
          this.el.redMoonAlert.classList.add('hidden');
        }
      }
    }

    if (clockText !== this.lastClockText) {
      this.lastClockText = clockText;
      this.el.clockTime.textContent = clockText;
    }

    if (phase.key !== this.lastPhaseKey) {
      this.lastPhaseKey = phase.key;
      this.el.phaseIndicator.dataset.phase = phase.key;
      this.el.phaseLabel.textContent = phase.label;
      this.el.phaseIcon.innerHTML =
        phase.key === 'day' ? SUN_SVG : phase.key === 'night' ? MOON_SVG : TWILIGHT_SVG;
    }

    this.el.cycleMarker.style.left = `${(dayFraction * 100).toFixed(2)}%`;
  }

  setBuildSheetOpen(open, resources) {
    this.sheetOpen = open;
    this.el.buildSheet.classList.toggle('hidden', !open);
    document.body.classList.toggle('sheet-open', open);
    if (open && resources) {
      this._syncBuildAffordability(resources);
    }
  }

  setStrategyOpen(open, tab, state, world) {
    this.strategyOpen = open;
    if (tab) this.activeStrategyTab = tab;
    this.el.strategySheet.classList.toggle('hidden', !open);
    document.body.classList.toggle('strategy-open', open);

    for (const t of this.el.strategyTabs) {
      const active = t.dataset.tab === this.activeStrategyTab;
      t.classList.toggle('active', active);
      t.setAttribute('aria-selected', active ? 'true' : 'false');
    }

    if (open && state && world) {
      this.renderStrategyContent(state, world);
    }
  }

  syncResearchProgress(state) {
    if (this.strategyOpen && this.activeStrategyTab === 'research') {
      if (state.activeResearch && this.researchProgressFill && this.researchProgressVal) {
        const pct = Math.min(100, Math.round(state.activeResearch.progress * 100));
        this.researchProgressFill.style.width = `${pct}%`;
        this.researchProgressVal.textContent = `${pct}%`;
      }
    }
    if (this.strategyOpen && this.activeStrategyTab === 'map') {
      if (state.expedition && this.expeditionProgressFill && this.expeditionProgressVal) {
        const pct = Math.min(100, Math.round(state.expedition.progress * 100));
        this.expeditionProgressFill.style.width = `${pct}%`;
        this.expeditionProgressVal.textContent = `${pct}%`;
      }
    }
  }

  renderStrategyContent(state, world) {
    const body = this.el.strategyBody;
    body.innerHTML = '';
    this.researchProgressFill = null;
    this.researchProgressVal = null;
    this.expeditionProgressFill = null;
    this.expeditionProgressVal = null;

    if (this.activeStrategyTab === 'research') {
      this._renderResearchTab(body, state);
    } else if (this.activeStrategyTab === 'laws') {
      this._renderLawsTab(body, state);
    } else if (this.activeStrategyTab === 'workshop') {
      this._renderWorkshopTab(body, state, world);
    } else if (this.activeStrategyTab === 'map') {
      this._renderMapTab(body, state, world);
    }
  }

  _renderMapTab(body, state, world) {
    const exp = state.expedition;
    if (exp) {
      this.planningLocationId = null;
      const pct = Math.min(100, Math.round(exp.progress * 100));
      const phaseText =
        exp.phase === 'outbound'
          ? 'A caminho do objetivo'
          : exp.phase === 'encounter'
            ? 'Encontro tático aguardando decisão!'
            : 'Retornando à base com suprimentos';

      const banner = document.createElement('div');
      banner.className = 'strat-banner';
      banner.innerHTML = `
        <strong>Expedição Ativa: ${exp.locationName}</strong>
        <div style="margin-top:3px;">${phaseText} (${exp.survivorIds.length} sobreviventes${exp.includeDog ? ' + Koda' : ''})</div>
        <div class="meter-row" style="margin-top:6px;">
          <span class="meter-label">Viagem</span>
          <div class="meter-track"><div class="meter-fill warn" style="width:${pct}%"></div></div>
          <span class="meter-val">${pct}%</span>
        </div>
      `;
      this.expeditionProgressFill = banner.querySelector('.meter-fill');
      this.expeditionProgressVal = banner.querySelector('.meter-val');
      body.appendChild(banner);
    }

    if (this.planningLocationId && !exp) {
      const loc = state.regionalMap.find((l) => l.id === this.planningLocationId);
      if (loc) {
        const banner = document.createElement('div');
        banner.className = 'strat-banner';
        banner.innerHTML = `<strong>Esquadrão para ${loc.name}</strong> · Selecione até 4 sobreviventes (${this.selectedSquadIds.length}/4)`;
        body.appendChild(banner);

        const list = document.createElement('div');
        list.className = 'squad-list';

        for (const u of world.survivors) {
          if (u.onExpedition) continue;
          const isSel = this.selectedSquadIds.includes(u.id);
          const gearTags = [];
          if (u.equipment && u.equipment.weapon === 'compound_bow') gearTags.push('Arco');
          if (u.equipment && u.equipment.weapon === 'hunting_rifle') gearTags.push('Rifle');
          if (u.equipment && u.equipment.armor === 'improvised_vest') gearTags.push('Colete');
          if (u.equipment && u.equipment.pack === 'tactical_pack') gearTags.push('Mochila 2x');

          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = `squad-pick ${isSel ? 'selected' : ''}`;
          btn.innerHTML = `
            <div>
              <strong>${u.name}</strong> <span class="squad-meta">(${u.profession} · Saúde ${Math.round(u.health)}%)</span>
              <div class="squad-meta">${gearTags.length ? gearTags.join(' · ') : 'Sem equipamentos extras'}</div>
            </div>
            <span>${isSel ? '✓' : '+'}</span>
          `;
          btn.addEventListener('click', () => {
            if (isSel) {
              this.selectedSquadIds = this.selectedSquadIds.filter((id) => id !== u.id);
            } else if (this.selectedSquadIds.length < 4) {
              this.selectedSquadIds.push(u.id);
            }
            this.renderStrategyContent(state, world);
          });
          list.appendChild(btn);
        }

        if (world.dog && !world.dog.onExpedition) {
          const dogBtn = document.createElement('button');
          dogBtn.type = 'button';
          dogBtn.className = `squad-pick ${this.includeDogInSquad ? 'selected' : ''}`;
          dogBtn.innerHTML = `
            <div>
              <strong>Koda (Cão de Guarda)</strong>
              <div class="squad-meta">Bônus em furtividade e emboscadas (sai temporariamente da base)</div>
            </div>
            <span>${this.includeDogInSquad ? '✓' : '+'}</span>
          `;
          dogBtn.addEventListener('click', () => {
            this.includeDogInSquad = !this.includeDogInSquad;
            this.renderStrategyContent(state, world);
          });
          list.appendChild(dogBtn);
        }

        body.appendChild(list);

        const actions = document.createElement('div');
        actions.className = 'fab-row';
        actions.style.marginTop = '6px';

        const backBtn = document.createElement('button');
        backBtn.type = 'button';
        backBtn.className = 'prof-btn';
        backBtn.textContent = 'Voltar';
        backBtn.addEventListener('click', () => {
          this.planningLocationId = null;
          this.renderStrategyContent(state, world);
        });

        const sendBtn = document.createElement('button');
        sendBtn.type = 'button';
        sendBtn.className = 'action-btn';
        sendBtn.style.flex = '1';
        sendBtn.textContent = `Enviar Expedição (${loc.distanceHours}h)`;
        sendBtn.disabled = this.selectedSquadIds.length === 0;
        sendBtn.addEventListener('click', () => {
          this.callbacks.onStartExpedition(loc.id, this.selectedSquadIds.slice(), this.includeDogInSquad);
          this.planningLocationId = null;
          this.selectedSquadIds = [];
          this.includeDogInSquad = false;
        });

        actions.appendChild(backBtn);
        actions.appendChild(sendBtn);
        body.appendChild(actions);
        return;
      }
    }

    if (!exp) {
      const banner = document.createElement('div');
      banner.className = 'strat-banner';
      banner.innerHTML =
        '<strong>Mapa Regional</strong> — Envie até 4 sobreviventes equipados (e opcionalmente Koda) para saquear locais fora dos muros.';
      body.appendChild(banner);
    }

    const list = document.createElement('div');
    list.className = 'strat-list';

    const threatClass = (lvl) =>
      lvl <= 1 ? 'threat-low' : lvl === 2 ? 'threat-mid' : lvl === 3 ? 'threat-high' : 'threat-ext';

    for (const loc of state.regionalMap) {
      const card = document.createElement('div');
      card.className = `strat-card ${loc.looted ? 'locked' : ''}`;
      card.innerHTML = `
        <div class="strat-card-head">
          <span class="strat-card-title">${loc.name}</span>
          <span class="strat-tag ${threatClass(loc.threatLevel)}">Ameaça ${loc.threat}</span>
        </div>
        <p class="strat-desc">Distância: <strong>${loc.distanceHours}h</strong> · Recursos: ${loc.possibleLoot.join(', ')}</p>
      `;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'action-btn';
      btn.textContent = loc.looted
        ? 'Local já saqueado'
        : exp
          ? 'Expedição em andamento'
          : 'Montar Esquadrão';
      btn.disabled = loc.looted || Boolean(exp);
      btn.addEventListener('click', () => {
        this.planningLocationId = loc.id;
        this.selectedSquadIds = [];
        this.includeDogInSquad = false;
        this.renderStrategyContent(state, world);
      });
      card.appendChild(btn);
      list.appendChild(card);
    }

    body.appendChild(list);
  }

  syncEventModal(state) {
    const expEncounter = state.expedition && state.expedition.phase === 'encounter';
    const baseEvent = state.activeBaseEvent;

    if (!expEncounter && !baseEvent) {
      if (this.activeModalKey !== null) {
        this.activeModalKey = null;
        this.el.eventModal.classList.add('hidden');
      }
      return;
    }

    if (expEncounter) {
      const key = `encounter:${state.expedition.locationId}`;
      if (key === this.activeModalKey) return;
      this.activeModalKey = key;

      this.el.eventModal.classList.remove('hidden');
      this.el.eventBadge.textContent = 'ENCONTRO TÁTICO · EXPEDIÇÃO';
      this.el.eventTitle.textContent = state.expedition.locationName;
      this.el.eventText.textContent = state.expedition.encounterText;
      this.el.eventChoices.innerHTML = '';

      for (const app of TACTICAL_APPROACHES) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'event-choice-btn';
        btn.innerHTML = `<strong>${app.name}</strong><span>${app.desc}</span>`;
        btn.addEventListener('click', () => {
          this.callbacks.onResolveEncounter(app.id);
        });
        this.el.eventChoices.appendChild(btn);
      }
    } else if (baseEvent) {
      const key = `base:${baseEvent.id}:${state.baseEventCount || 0}`;
      if (key === this.activeModalKey) return;
      this.activeModalKey = key;

      this.el.eventModal.classList.remove('hidden');
      this.el.eventBadge.textContent = 'EVENTO NA BASE';
      this.el.eventTitle.textContent = baseEvent.title;
      this.el.eventText.textContent = baseEvent.text;
      this.el.eventChoices.innerHTML = '';

      for (const ch of baseEvent.choices) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'event-choice-btn';
        const res = state.resources;
        let unavailable = false;
        if (baseEvent.id === 'refugees_gate' && ch.id === 'accept' && res.population >= res.maxPopulation) unavailable = true;
        if (baseEvent.id === 'nomad_trader' && ch.id === 'trade_meds' && res.meds < 2) unavailable = true;
        if (baseEvent.id === 'nomad_trader' && ch.id === 'trade_scrap' && res.scrap < 10) unavailable = true;
        if (baseEvent.id === 'workshop_fire' && ch.id === 'use_water' && res.water < 8) unavailable = true;
        if (baseEvent.id === 'radio_distress' && ch.id === 'help_radio' && (res.food < 4 || res.meds < 1)) unavailable = true;

        btn.disabled = unavailable;
        if (unavailable) btn.style.opacity = '0.45';
        btn.innerHTML = `<strong>${ch.label}</strong><span>${ch.hint}</span>`;
        btn.addEventListener('click', () => {
          this.callbacks.onResolveBaseEvent(ch.id);
        });
        this.el.eventChoices.appendChild(btn);
      }
    }
  }

  _renderResearchTab(body, state) {
    const active = state.activeResearch;
    const banner = document.createElement('div');
    banner.className = 'strat-banner';

    if (active) {
      const tech = TECH_TREE.find((t) => t.id === active.id);
      const pct = Math.min(100, Math.round(active.progress * 100));
      banner.innerHTML = `
        <strong>Pesquisando: ${tech ? tech.name : active.id}</strong>
        <div class="meter-row" style="margin-top:6px;">
          <span class="meter-label">Progresso</span>
          <div class="meter-track"><div class="meter-fill warn" style="width:${pct}%"></div></div>
          <span class="meter-val">${pct}%</span>
        </div>
      `;
      this.researchProgressFill = banner.querySelector('.meter-fill');
      this.researchProgressVal = banner.querySelector('.meter-val');
    } else {
      banner.innerHTML =
        '<strong>Árvore Tecnológica</strong> — Escolha uma tecnologia abaixo. Construtores e Médicos aceleram a pesquisa.';
    }
    body.appendChild(banner);

    const branches = ['Defesa', 'Sobrevivência', 'Armamento'];
    for (const branch of branches) {
      const h = document.createElement('h3');
      h.className = 'branch-title';
      h.textContent = `Ramo · ${branch}`;
      body.appendChild(h);

      const list = document.createElement('div');
      list.className = 'strat-list';

      for (const tech of TECH_TREE.filter((t) => t.branch === branch)) {
        const unlocked = state.unlockedTechs.includes(tech.id);
        const isCurrent = active && active.id === tech.id;
        const reqMet = !tech.requires || state.unlockedTechs.includes(tech.requires);
        const affordable = canAfford(state.resources, tech.cost);

        const card = document.createElement('div');
        card.className = `strat-card ${unlocked ? 'unlocked' : !reqMet ? 'locked' : ''}`;

        const tagText = unlocked
          ? 'Concluída'
          : isCurrent
            ? 'Em andamento'
            : !reqMet
              ? 'Requer anterior'
              : formatCostShort(tech.cost);
        const tagClass = unlocked ? 'ok' : isCurrent ? 'active' : '';

        card.innerHTML = `
          <div class="strat-card-head">
            <span class="strat-card-title">${tech.name}</span>
            <span class="strat-tag ${tagClass}">${tagText}</span>
          </div>
          <p class="strat-desc">${tech.description}</p>
        `;

        if (!unlocked && !isCurrent) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'action-btn';
          btn.textContent = active
            ? 'Outra pesquisa em andamento'
            : !reqMet
              ? 'Bloqueada (pesquise a anterior)'
              : `Iniciar Pesquisa (${formatCostShort(tech.cost)})`;
          btn.disabled = Boolean(active) || !reqMet || !affordable;
          btn.addEventListener('click', () => this.callbacks.onStartResearch(tech));
          card.appendChild(btn);
        }

        list.appendChild(card);
      }

      body.appendChild(list);
    }
  }

  _renderLawsTab(body, state) {
    const daysLeft = Math.max(0, state.nextLawDay - state.day);
    const canSign = daysLeft === 0;

    const banner = document.createElement('div');
    banner.className = 'strat-banner';
    banner.innerHTML = canSign
      ? '<strong>Livro de Leis Disponível</strong> — Você pode assinar 1 nova lei permanente agora. Próximo decreto será liberado 3 dias após a assinatura.'
      : `<strong>Decreto em Recarga</strong> — Nova lei poderá ser assinada no <strong>Dia ${state.nextLawDay}</strong> (faltam ${daysLeft} dia${daysLeft > 1 ? 's' : ''}).`;
    body.appendChild(banner);

    const list = document.createElement('div');
    list.className = 'strat-list';

    for (const law of COLONY_LAWS) {
      const enacted = state.activeLaws.includes(law.id);
      const card = document.createElement('div');
      card.className = `strat-card ${enacted ? 'enacted' : ''}`;

      card.innerHTML = `
        <div class="strat-card-head">
          <span class="strat-card-title">${law.name}</span>
          <span class="strat-tag ${enacted ? 'ok' : ''}">${enacted ? 'Em Vigor' : 'Permanente'}</span>
        </div>
        <div class="law-effects">
          <span class="law-pro">✓ ${law.pro}</span>
          <span class="law-con">✕ ${law.con}</span>
        </div>
      `;

      if (!enacted) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'action-btn';
        btn.textContent = canSign ? 'Assinar Lei' : `Disponível no Dia ${state.nextLawDay}`;
        btn.disabled = !canSign;
        btn.addEventListener('click', () => this.callbacks.onSignLaw(law));
        card.appendChild(btn);
      }

      list.appendChild(card);
    }

    body.appendChild(list);
  }

  _renderWorkshopTab(body, state, world) {
    const hasWorkshop = world.structures.some((s) => s.kind === 'workshop');
    const banner = document.createElement('div');
    banner.className = 'strat-banner';
    banner.innerHTML = hasWorkshop
      ? '<strong>Oficina Ativa</strong> — Fabrique equipamentos aqui e equipe-os individualmente tocando em qualquer sobrevivente.'
      : '<strong>Oficina Necessária</strong> — Construa uma <strong>Oficina</strong> pelo menu Construir para fabricar equipamentos individuais.';
    body.appendChild(banner);

    const list = document.createElement('div');
    list.className = 'strat-list';

    for (const item of EQUIPMENT_CATALOG) {
      const stock = state.equipmentStock[item.id] || 0;
      const affordable = canAfford(state.resources, item.cost);

      const card = document.createElement('div');
      card.className = 'strat-card';
      card.innerHTML = `
        <div class="strat-card-head">
          <span class="strat-card-title">${item.name}</span>
          <span class="strat-tag ${stock > 0 ? 'ok' : ''}">Estoque: ${stock}</span>
        </div>
        <p class="strat-desc">${item.effect}</p>
      `;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'action-btn';
      btn.textContent = hasWorkshop
        ? `Fabricar (${formatCostShort(item.cost)})`
        : 'Requer Oficina construída';
      btn.disabled = !hasWorkshop || !affordable;
      btn.addEventListener('click', () => this.callbacks.onCraftEquipment(item));
      card.appendChild(btn);

      list.appendChild(card);
    }

    body.appendChild(list);
  }

  updatePlacementBar(placement) {
    const active = Boolean(placement && placement.blueprint);
    this.el.placementBar.classList.toggle('hidden', !active);
    document.body.classList.toggle('placement-open', active);
    if (!active) return;

    const count = placement.validCount || 0;
    const totalCells = placement.cells ? placement.cells.length : 0;
    const bp = placement.blueprint;

    this.el.placementName.textContent =
      count > 1 ? `${count}x ${bp.name}` : bp.name;

    if (count > 0) {
      const costText = formatCostShort(placement.totalCost || bp.cost);
      const blockedNote = totalCells > count ? ` (${totalCells - count} bloq.)` : '';
      this.el.placementHint.textContent = `${costText}${blockedNote} · Arraste p/ desenhar · 2 dedos p/ mover`;
      this.el.placementHint.classList.remove('error');
      this.el.placeConfirm.disabled = false;
    } else {
      this.el.placementHint.textContent =
        placement.reason || 'Posição bloqueada ou sem recursos';
      this.el.placementHint.classList.add('error');
      this.el.placeConfirm.disabled = true;
    }
  }

  updateSelection(selected, state) {
    if (!selected) {
      this.activeSelectionKey = null;
      this.selectionRefs = null;
      this.el.selCard.classList.add('hidden');
      document.body.classList.remove('selection-open');
      return;
    }

    const key = `${selected.type}:${selected.entity.id}`;
    this.el.selCard.classList.remove('hidden');
    document.body.classList.add('selection-open');

    if (key !== this.activeSelectionKey) {
      this.activeSelectionKey = key;
      this._buildSelectionDOM(selected, state);
    }

    this._syncSelectionValues(selected, state);
  }

  _buildSelectionDOM(selected, state) {
    const resources = state.resources;
    this.el.selBars.innerHTML = '';
    this.el.selStats.innerHTML = '';
    this.el.selActions.innerHTML = '';

    if (selected.type === 'structure') {
      const s = selected.entity;
      this.el.selBadge.textContent = s.kind === 'treehouse' ? 'ABRIGO CENTRAL' : 'ESTRUTURA';
      this.el.selTitle.textContent = s.name;
      this.el.selSubtitle.textContent = s.subtitle;
      this.el.selDesc.textContent = s.description;

      const refs = {
        type: 'structure',
        integrityFill: null,
        integrityVal: null,
        repairBtn: null,
        popPill: null,
      };

      if (s.maxIntegrity) {
        const row = document.createElement('div');
        row.className = 'meter-row';
        row.innerHTML = `
          <span class="meter-label">Integridade</span>
          <div class="meter-track"><div class="meter-fill good"></div></div>
          <span class="meter-val">100%</span>
        `;
        this.el.selBars.appendChild(row);
        refs.integrityFill = row.querySelector('.meter-fill');
        refs.integrityVal = row.querySelector('.meter-val');
      }

      const pills = [];
      if (s.rangeTiles) pills.push({ label: 'Alcance', value: `${s.rangeTiles.toFixed(1)} tiles` });
      if (s.kind === 'garden') pills.push({ label: 'Produção', value: 'Comida / ciclo' });
      if (s.kind === 'rain_collector') pills.push({ label: 'Produção', value: 'Água / ciclo' });
      if (s.kind === 'workshop') pills.push({ label: 'Função', value: 'Munição + Equipamentos' });
      if (s.kind === 'infirmary') pills.push({ label: 'Função', value: 'Cura usando Remédios' });
      if (s.kind === 'bunkhouse') pills.push({ label: 'Capacidade', value: '+4 sobreviventes' });
      if (s.kind === 'spike_trap') pills.push({ label: 'Efeito', value: 'Perfura e desacelera' });
      if (s.kind === 'scrap_mine') pills.push({ label: 'Efeito', value: 'Explosão em área (rearmável)' });
      if (s.kind === 'treehouse') {
        pills.push({
          key: 'pop',
          label: 'Abrigo',
          value: `${resources.population}/${resources.maxPopulation} vagas`,
        });
      }

      for (const st of pills) {
        const span = document.createElement('span');
        span.className = 'sel-stat-pill';
        span.innerHTML = `${st.label}: <strong>${st.value}</strong>`;
        this.el.selStats.appendChild(span);
        if (st.key === 'pop') refs.popPill = span.querySelector('strong');
      }

      if (s.kind === 'workshop') {
        const craftBtn = document.createElement('button');
        craftBtn.type = 'button';
        craftBtn.className = 'action-btn';
        craftBtn.textContent = 'Fabricar Equipamentos Individuais';
        craftBtn.addEventListener('click', () => this.callbacks.onOpenStrategy('workshop'));
        this.el.selActions.appendChild(craftBtn);
      }

      if (s.repairable) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'action-btn';
        btn.textContent = `Reparar Estrutura (${formatCostShort(s.repairCost)})`;
        btn.addEventListener('click', () => this.callbacks.onRepairStructure(s));
        this.el.selActions.appendChild(btn);
        refs.repairBtn = btn;
      }

      this.selectionRefs = refs;
    } else if (selected.type === 'survivor') {
      const u = selected.entity;
      this.el.selTitle.textContent = u.name;
      this.el.selDesc.textContent = u.bio;

      const makeMeter = (label) => {
        const row = document.createElement('div');
        row.className = 'meter-row';
        row.innerHTML = `
          <span class="meter-label">${label}</span>
          <div class="meter-track"><div class="meter-fill good"></div></div>
          <span class="meter-val">0%</span>
        `;
        this.el.selBars.appendChild(row);
        return {
          fill: row.querySelector('.meter-fill'),
          val: row.querySelector('.meter-val'),
        };
      };

      const hpMeter = makeMeter('Saúde');
      const hungerMeter = makeMeter('Fome');
      const energyMeter = makeMeter('Energia');

      // Profissão
      const labelEl = document.createElement('span');
      labelEl.className = 'sel-action-label';
      labelEl.textContent = 'Reatribuir Função';
      this.el.selActions.appendChild(labelEl);

      const grid = document.createElement('div');
      grid.className = 'prof-grid';
      const profBtns = [];
      for (const prof of PROFESSIONS) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'prof-btn';
        btn.textContent = prof;
        btn.dataset.prof = prof;
        btn.addEventListener('click', () => {
          this.callbacks.onAssignProfession(u, prof);
        });
        grid.appendChild(btn);
        profBtns.push(btn);
      }
      this.el.selActions.appendChild(grid);

      // Equipamentos Individuais (slots Arma, Proteção, Mochila)
      const gearLabel = document.createElement('span');
      gearLabel.className = 'sel-action-label';
      gearLabel.style.marginTop = '4px';
      gearLabel.textContent = 'Equipamentos Individuais';
      this.el.selActions.appendChild(gearLabel);

      const slotsBox = document.createElement('div');
      slotsBox.className = 'gear-slots';

      const slotDefs = [
        { slot: 'weapon', label: 'Arma' },
        { slot: 'armor', label: 'Proteção' },
        { slot: 'pack', label: 'Mochila' },
      ];
      const gearRefs = {};

      for (const sd of slotDefs) {
        const row = document.createElement('div');
        row.className = 'gear-slot-row';

        const info = document.createElement('div');
        info.className = 'gear-slot-info';
        info.innerHTML = `<span class="gear-slot-label">${sd.label}</span><span class="gear-slot-item">Nenhum</span>`;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'gear-mini-btn';
        btn.addEventListener('click', () => {
          this.callbacks.onCycleEquipment(u, sd.slot);
        });

        row.appendChild(info);
        row.appendChild(btn);
        slotsBox.appendChild(row);
        gearRefs[sd.slot] = {
          itemEl: info.querySelector('.gear-slot-item'),
          btn,
        };
      }
      this.el.selActions.appendChild(slotsBox);

      this.selectionRefs = {
        type: 'survivor',
        hpMeter,
        hungerMeter,
        energyMeter,
        profBtns,
        gearRefs,
      };
    } else if (selected.type === 'dog') {
      const dog = selected.entity;
      this.el.selBadge.textContent = 'CÃO DE GUARDA';
      this.el.selTitle.textContent = dog.name;
      this.el.selSubtitle.textContent = dog.activity;
      this.el.selDesc.textContent = dog.bio;

      const span = document.createElement('span');
      span.className = 'sel-stat-pill';
      span.innerHTML = `Alerta: <strong>${dog.alertDir ? dog.alertDir.label : 'Perímetro'}</strong>`;
      this.el.selStats.appendChild(span);

      this.selectionRefs = { type: 'dog', alertPill: span.querySelector('strong') };
    }
  }

  _syncSelectionValues(selected, state) {
    if (!this.selectionRefs) return;
    const resources = state.resources;

    if (selected.type === 'structure' && this.selectionRefs.type === 'structure') {
      const s = selected.entity;
      const refs = this.selectionRefs;

      if (refs.integrityFill && s.maxIntegrity) {
        const pct = Math.round((s.integrity / s.maxIntegrity) * 100);
        const cls = pct > 65 ? 'good' : pct > 35 ? 'warn' : 'bad';
        refs.integrityFill.className = `meter-fill ${cls}`;
        refs.integrityFill.style.width = `${pct}%`;
        refs.integrityVal.textContent = `${pct}%`;
      }

      if (refs.popPill) {
        refs.popPill.textContent = `${resources.population}/${resources.maxPopulation} vagas`;
      }

      if (refs.repairBtn) {
        const needsRepair = s.integrity < s.maxIntegrity - 0.5;
        refs.repairBtn.style.display = needsRepair ? 'block' : 'none';
        refs.repairBtn.disabled = !canAfford(resources, s.repairCost);
      }
    } else if (selected.type === 'survivor' && this.selectionRefs.type === 'survivor') {
      const u = selected.entity;
      const refs = this.selectionRefs;

      this.el.selBadge.textContent = `${u.profession.toUpperCase()} · ${u.mood.toUpperCase()}`;
      this.el.selSubtitle.textContent = u.activity;

      const hp = Math.round(u.health);
      const hunger = Math.round(u.hunger);
      const energy = Math.round(u.energy);

      const setMeter = (m, val, cls) => {
        m.fill.className = `meter-fill ${cls}`;
        m.fill.style.width = `${val}%`;
        m.val.textContent = `${val}%`;
      };

      setMeter(refs.hpMeter, hp, hp > 65 ? 'good' : hp > 40 ? 'warn' : 'bad');
      setMeter(refs.hungerMeter, hunger, hunger < 40 ? 'good' : hunger < 70 ? 'warn' : 'bad');
      setMeter(refs.energyMeter, energy, energy > 55 ? 'good' : energy > 30 ? 'warn' : 'bad');

      for (const btn of refs.profBtns) {
        btn.classList.toggle('active', btn.dataset.prof === u.profession);
      }

      // Atualiza slots de equipamento in-place
      for (const slot of ['weapon', 'armor', 'pack']) {
        const gRef = refs.gearRefs[slot];
        const eqId = u.equipment ? u.equipment[slot] : null;
        const eqItem = eqId ? EQUIPMENT_CATALOG.find((e) => e.id === eqId) : null;
        const availableInStock = EQUIPMENT_CATALOG.some(
          (e) => e.slot === slot && (state.equipmentStock[e.id] || 0) > 0
        );

        const slotItems = EQUIPMENT_CATALOG.filter((e) => e.slot === slot);
        const curIdx = eqId ? slotItems.findIndex((e) => e.id === eqId) : -1;
        const hasNextInStock = slotItems
          .slice(curIdx + 1)
          .some((e) => (state.equipmentStock[e.id] || 0) > 0);

        gRef.itemEl.textContent = eqItem ? `${eqItem.name}` : 'Vazio';
        if (eqItem) {
          gRef.btn.textContent = hasNextInStock ? 'Trocar' : 'Remover';
          gRef.btn.className = hasNextInStock ? 'gear-mini-btn' : 'gear-mini-btn unequip';
          gRef.btn.disabled = false;
        } else if (availableInStock) {
          gRef.btn.textContent = 'Equipar';
          gRef.btn.className = 'gear-mini-btn';
          gRef.btn.disabled = false;
        } else {
          gRef.btn.textContent = 'Sem estoque';
          gRef.btn.className = 'gear-mini-btn';
          gRef.btn.disabled = true;
        }
      }
    } else if (selected.type === 'dog' && this.selectionRefs.type === 'dog') {
      const dog = selected.entity;
      this.el.selSubtitle.textContent = dog.activity;
      if (this.selectionRefs.alertPill) {
        this.selectionRefs.alertPill.textContent = dog.alertDir ? dog.alertDir.label : 'Perímetro';
      }
    }
  }
}


  // ===== src/main.js =====









const canvas = document.getElementById('game-canvas');
let world = generateWorld(2049);
const sound = new SoundEngine();
const TUTORIAL_PREF_KEY = 'ultimo_refugio_tutorial_enabled';

function loadTutorialPref() {
  try {
    const v = localStorage.getItem(TUTORIAL_PREF_KEY);
    return v === null ? true : v === '1';
  } catch {
    return true;
  }
}

function saveTutorialPref(enabled) {
  try {
    localStorage.setItem(TUTORIAL_PREF_KEY, enabled ? '1' : '0');
  } catch {}
}

// Desbloqueia Web Audio no primeiro toque/clique do usuário (requisito mobile)
window.addEventListener('pointerdown', () => sound.unlock(), { once: true });

// Clique tátil discreto em botões da UI
document.addEventListener('click', (e) => {
  if (e.target && e.target.closest('button')) {
    sound.unlock();
    sound.playUiClick();
  }
});

const state = {
  inMainMenu: true,
  difficulty: 'survivor',
  tutorialEnabled: loadTutorialPref(),
  day: 1,
  dayFraction: 0.88, // Menu Principal inicia com atmosfera noturna/fogueira viva
  speed: 1,
  resources: { ...INITIAL_RESOURCES },
  selected: null,
  showGrid: false,
  placement: null,
  pauseMenuOpen: false,
  sound,

  // Camadas estratégicas
  equipmentStock: {
    compound_bow: 1,
    hunting_rifle: 0,
    improvised_vest: 0,
    tactical_pack: 1,
  },
  unlockedTechs: [],
  activeResearch: null,
  activeLaws: [],
  nextLawDay: 1,
  lastWaveDay: 0,
  nextWaveDirs: chooseWaveDirections(1),

  // Exploração Regional e Eventos Narrativos
  regionalMap: generateRegionalMap(2049),
  expedition: null,
  activeBaseEvent: null,
  baseEventCount: 0,
  nextBaseEventAt: 1.85,
  eventMoraleOffset: 0,
  rareSeedsBonus: false,
  activeSaveSlot: getActiveSaveSlot(),
  lastAutoSaveDay: 1,
};

function resetForNewGame(difficultyKey = 'survivor') {
  const diff = DIFFICULTY_PRESETS[difficultyKey] || DIFFICULTY_PRESETS.survivor;
  const rMult = diff.resourceMult || 1.0;

  world = generateWorld(2049);
  renderer.terrainCache = null;
  renderer.fogCache = null;

  state.difficulty = diff.id;
  state.inMainMenu = false;
  state.day = 1;
  state.dayFraction = 0.34;
  state.speed = 1;
  state.selected = null;
  state.showGrid = false;
  state.placement = null;
  state.pauseMenuOpen = false;
  state.resources = {
    wood: Math.round(INITIAL_RESOURCES.wood * rMult),
    scrap: Math.round(INITIAL_RESOURCES.scrap * rMult),
    food: Math.round(INITIAL_RESOURCES.food * rMult),
    water: Math.round(INITIAL_RESOURCES.water * rMult),
    ammo: Math.round(INITIAL_RESOURCES.ammo * rMult),
    meds: Math.max(2, Math.round(INITIAL_RESOURCES.meds * rMult)),
    parts: INITIAL_RESOURCES.parts,
    morale: INITIAL_RESOURCES.morale,
    population: INITIAL_RESOURCES.population,
    maxPopulation: INITIAL_RESOURCES.maxPopulation,
  };
  state.equipmentStock = {
    compound_bow: 1,
    hunting_rifle: 0,
    improvised_vest: 0,
    tactical_pack: 1,
  };
  state.unlockedTechs = [];
  state.activeResearch = null;
  state.activeLaws = [];
  state.nextLawDay = 1;
  state.lastWaveDay = 0;
  state.lastAutoSaveDay = 1;
  state.nextWaveDirs = chooseWaveDirections(1);
  state.regionalMap = generateRegionalMap(2049);
  state.expedition = null;
  state.activeBaseEvent = null;
  state.baseEventCount = 0;
  state.nextBaseEventAt = 1.85;
  state.eventMoraleOffset = 0;
  state.rareSeedsBonus = false;

  const hq = world.structures[0];
  const pos = gridToWorld(hq.col + (hq.width - 1) * 0.5, hq.row + (hq.height - 1) * 0.5);
  camera.x = pos.x;
  camera.y = pos.y - 18;
  camera.hasInteracted = false;

  ui.setMainMenuOpen(false);
  ui.updateResources(state.resources);
  ui.updateSpeedButtons(1);
  ui.updateSelection(null, state);
  ui.updateClock(state.day, state.dayFraction);
  if (state.tutorialEnabled) {
    ui.startTutorial();
  } else {
    ui.dismissGuide();
  }
}

function getActiveSlotSummary() {
  const summaries = getSlotSummaries();
  return summaries.find((s) => s.slot === state.activeSaveSlot) || summaries.find((s) => !s.empty) || null;
}

const renderer = new IsoRenderer(canvas);
let structureCounter = 100;

function validateTileTerrain(col, row) {
  if (col < 1 || row < 1 || col >= world.size - 1 || row >= world.size - 1) {
    return { ok: false, reason: 'Fora dos limites do mapa' };
  }
  const tile = world.tiles[row][col];
  if (tile.fog > 0.35) {
    return { ok: false, reason: 'Área oculta pela neblina' };
  }
  if (tile.type === TILE_TYPES.DENSE_FOREST || tile.trees.length > 0) {
    return { ok: false, reason: 'Terreno ocupado pela floresta' };
  }
  if (tile.structureId) {
    return { ok: false, reason: 'Já existe uma estrutura neste local' };
  }
  return { ok: true, reason: '' };
}

function recomputePlacementState(placement) {
  if (!placement || !placement.blueprint) return;
  const bp = placement.blueprint;
  const used = {};
  let validCount = 0;
  let firstError = '';

  for (const cell of placement.cells) {
    const terr = validateTileTerrain(cell.col, cell.row);
    if (!terr.ok) {
      cell.valid = false;
      cell.reason = terr.reason;
      if (!firstError) firstError = terr.reason;
      continue;
    }

    // Verifica se ainda há recursos suficientes no estoque acumulado
    let enough = true;
    for (const [k, v] of Object.entries(bp.cost || {})) {
      if ((state.resources[k] || 0) < (used[k] || 0) + v) {
        enough = false;
        break;
      }
    }

    if (!enough) {
      cell.valid = false;
      cell.reason = 'Recursos insuficientes';
      if (!firstError) firstError = 'Recursos insuficientes';
    } else {
      cell.valid = true;
      cell.reason = '';
      validCount += 1;
      for (const [k, v] of Object.entries(bp.cost || {})) {
        used[k] = (used[k] || 0) + v;
      }
    }
  }

  placement.validCount = validCount;
  placement.totalCost = used;
  placement.valid = validCount > 0;
  placement.reason = validCount > 0 ? '' : firstError || 'Posição bloqueada';
}

function updatePreviewPathOnDrag(placement, toCol, toRow) {
  const path = placement.previewPath;
  if (!path || path.length === 0) {
    placement.previewPath = [{ col: toCol, row: toRow, valid: false, reason: '' }];
    placement.cells = placement.previewPath;
    recomputePlacementState(placement);
    return;
  }

  const last = path[path.length - 1];
  if (last.col === toCol && last.row === toRow) return;

  // Backtrack direto: se o dedo voltou para a penúltima ou qualquer célula já marcada na prévia
  const directIdx = path.findIndex((c) => c.col === toCol && c.row === toRow);
  if (directIdx !== -1 && directIdx < path.length - 1) {
    path.splice(directIdx + 1);
    placement.cells = path;
    recomputePlacementState(placement);
    return;
  }

  // Interpola passos entre a última célula e a atual (evita pular tiles em arrastes rápidos)
  const steps = Math.max(1, Math.abs(toCol - last.col), Math.abs(toRow - last.row));
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const c = Math.round(last.col + (toCol - last.col) * t);
    const r = Math.round(last.row + (toRow - last.row) * t);
    const curLast = path[path.length - 1];
    if (curLast.col === c && curLast.row === r) continue;

    const existingIdx = path.findIndex((item) => item.col === c && item.row === r);
    if (existingIdx !== -1) {
      // Passou por cima de célula já marcada -> desfaz células posteriores
      path.splice(existingIdx + 1);
    } else {
      path.push({ col: c, row: r, valid: false, reason: '' });
    }
  }

  placement.cells = path;
  recomputePlacementState(placement);
}

function findInitialPlacementTile(blueprint) {
  const camGrid = worldToGrid(camera.x, camera.y);
  const baseCol = Math.round(camGrid.col);
  const baseRow = Math.round(camGrid.row);

  for (let radius = 0; radius <= 6; radius++) {
    for (let dr = -radius; dr <= radius; dr++) {
      for (let dc = -radius; dc <= radius; dc++) {
        const c = baseCol + dc;
        const r = baseRow + dr;
        const terr = validateTileTerrain(c, r);
        if (terr.ok && canAfford(state.resources, blueprint.cost)) {
          return { col: c, row: r };
        }
      }
    }
  }
  return { col: baseCol, row: baseRow };
}

function spendResources(cost) {
  if (!cost) return;
  for (const [k, v] of Object.entries(cost)) {
    state.resources[k] = Math.max(0, (state.resources[k] || 0) - v);
  }
}

function exitPlacementMode() {
  state.placement = null;
  state.showGrid = false;
  ui.updatePlacementBar(null);
}

const ui = new GameUI({
  onSpeedChange: (speed) => {
    state.speed = speed;
    ui.updateSpeedButtons(speed);
    ui.completeTutorialStep('time');
  },
  onMenuContinue: () => {
    const summary = getActiveSlotSummary();
    if (summary && !summary.empty && loadFromSlot(summary.slot, world, state)) {
      state.activeSaveSlot = summary.slot;
      state.inMainMenu = false;
      ui.setMainMenuOpen(false);
      ui.dismissGuide();
      ui.updateResources(state.resources);
      ui.updateClock(state.day, state.dayFraction);
    }
  },
  onStartNewGame: (difficulty) => {
    resetForNewGame(difficulty);
  },
  onReturnToMainMenu: () => {
    saveToSlot(state.activeSaveSlot, world, state);
    state.pauseMenuOpen = false;
    state.inMainMenu = true;
    state.dayFraction = 0.88;
    ui.setPauseMenuOpen(false);
    ui.setStrategyOpen(false);
    ui.setBuildSheetOpen(false, state.resources);
    exitPlacementMode();
    ui.dismissGuide();
    ui.setMainMenuOpen(true, getActiveSlotSummary());
  },
  onToggleTutorialSetting: (enabled) => {
    state.tutorialEnabled = enabled;
    saveTutorialPref(enabled);
  },
  onOpenPauseMenu: () => {
    state.pauseMenuOpen = true;
    ui.setSaveFeedback('');
    ui.setPauseMenuOpen(true, getSlotSummaries(), state.activeSaveSlot);
  },
  onClosePauseMenu: () => {
    state.pauseMenuOpen = false;
    ui.setPauseMenuOpen(false);
  },
  onSaveSlot: (slot) => {
    if (saveToSlot(slot, world, state)) {
      state.activeSaveSlot = slot;
      ui.renderSaveSlots(getSlotSummaries(), state.activeSaveSlot);
      ui.setSaveFeedback(`Progresso salvo no Slot ${slot}.`);
    }
  },
  onLoadSlot: (slot) => {
    if (loadFromSlot(slot, world, state)) {
      state.activeSaveSlot = slot;
      state.selected = null;
      state.inMainMenu = false;
      state.pauseMenuOpen = false;
      ui.setMainMenuOpen(false);
      ui.setPauseMenuOpen(false);
      ui.dismissGuide();
      ui.updateResources(state.resources);
      ui.updateSelection(null, state);
      ui.updateClock(state.day, state.dayFraction);
      ui.setSaveFeedback(`Slot ${slot} carregado (Dia ${state.day}).`);
    }
  },
  onExportSave: () => {
    const json = exportSaveJson(world, state);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ultimo-refugio-dia${state.day}.json`;
    a.click();
    URL.revokeObjectURL(url);
    ui.setSaveFeedback('Backup JSON exportado.');
  },
  onImportSave: (rawText) => {
    if (importSaveJson(rawText, world, state)) {
      saveToSlot(state.activeSaveSlot, world, state);
      state.selected = null;
      state.inMainMenu = false;
      state.pauseMenuOpen = false;
      ui.setMainMenuOpen(false);
      ui.setPauseMenuOpen(false);
      ui.dismissGuide();
      ui.updateResources(state.resources);
      ui.updateSelection(null, state);
      ui.updateClock(state.day, state.dayFraction);
      ui.setSaveFeedback(`Backup importado para o Slot ${state.activeSaveSlot} (Dia ${state.day}).`);
    } else {
      ui.setSaveFeedback('Arquivo JSON inválido.');
    }
  },
  onSfxVolumeChange: (v) => {
    sound.unlock();
    sound.setSfxVolume(v);
  },
  onAmbVolumeChange: (v) => {
    sound.unlock();
    sound.setAmbientVolume(v);
  },
  onUiClick: () => {
    sound.unlock();
    sound.playUiClick();
  },
  onCenterCamera: () => {
    const hq = world.structures[0];
    const pos = gridToWorld(hq.col + (hq.width - 1) * 0.5, hq.row + (hq.height - 1) * 0.5);
    const defaultZoom =
      window.innerWidth >= 720
        ? CAMERA_LIMITS.defaultZoomTablet
        : CAMERA_LIMITS.defaultZoomMobile;
    camera.focusOn(pos.x, pos.y - 18, defaultZoom);
  },
  onClearSelection: () => {
    state.selected = null;
    ui.updateSelection(null, state);
  },
  onOpenBuildSheet: () => {
    state.selected = null;
    ui.updateSelection(null, state);
    ui.setStrategyOpen(false);
    exitPlacementMode();
    state.showGrid = true;
    ui.setBuildSheetOpen(true, state.resources);
  },
  onCloseBuildSheet: () => {
    ui.setBuildSheetOpen(false, state.resources);
    if (!state.placement) {
      state.showGrid = false;
    }
  },
  onOpenStrategy: (tab) => {
    state.selected = null;
    ui.updateSelection(null, state);
    ui.setBuildSheetOpen(false, state.resources);
    exitPlacementMode();
    ui.setStrategyOpen(true, tab, state, world);
  },
  onCloseStrategy: () => {
    ui.setStrategyOpen(false);
  },
  onSwitchStrategyTab: (tab) => {
    ui.setStrategyOpen(true, tab, state, world);
  },
  onStartResearch: (tech) => {
    if (state.activeResearch || state.unlockedTechs.includes(tech.id)) return;
    if (tech.requires && !state.unlockedTechs.includes(tech.requires)) return;
    if (!canAfford(state.resources, tech.cost)) return;

    spendResources(tech.cost);
    state.activeResearch = { id: tech.id, progress: 0 };
    const hq = world.structures[0];
    spawnFloatingText(world, hq.col + 0.5, hq.row + 0.5, `Pesquisando: ${tech.name}`, '#e8c47a');
    ui.updateResources(state.resources);
    ui.renderStrategyContent(state, world);
  },
  onSignLaw: (law) => {
    if (state.day < state.nextLawDay) return;
    if (state.activeLaws.includes(law.id)) return;

    state.activeLaws.push(law.id);
    state.nextLawDay = state.day + LAW_COOLDOWN_DAYS;
    const hq = world.structures[0];
    spawnFloatingText(world, hq.col + 0.5, hq.row + 0.5, `Lei assinada: ${law.name}`, '#f0b86b');
    ui.updateLawIndicator(false);
    ui.renderStrategyContent(state, world);
  },
  onCraftEquipment: (item) => {
    const hasWorkshop = world.structures.some((s) => s.kind === 'workshop');
    if (!hasWorkshop || !canAfford(state.resources, item.cost)) return;

    spendResources(item.cost);
    state.equipmentStock[item.id] = (state.equipmentStock[item.id] || 0) + 1;
    const ws = world.structures.find((s) => s.kind === 'workshop') || world.structures[0];
    spawnFloatingText(world, ws.col, ws.row, `+1 ${item.name}`, '#a7d49c');
    ui.updateResources(state.resources);
    ui.renderStrategyContent(state, world);
  },
  onCycleEquipment: (surv, slot) => {
    if (!surv.equipment) surv.equipment = { weapon: null, armor: null, pack: null };
    const slotItems = EQUIPMENT_CATALOG.filter((e) => e.slot === slot);
    const currentId = surv.equipment[slot];
    const currentIdx = currentId ? slotItems.findIndex((e) => e.id === currentId) : -1;

    // Devolve o item atual ao estoque primeiro
    if (currentId) {
      surv.equipment[slot] = null;
      state.equipmentStock[currentId] = (state.equipmentStock[currentId] || 0) + 1;
    }

    // Procura o próximo item disponível em estoque após o atual (permite ciclar Arco -> Rifle -> Vazio)
    let nextItem = null;
    for (let i = currentIdx + 1; i < slotItems.length; i++) {
      if ((state.equipmentStock[slotItems[i].id] || 0) > 0) {
        nextItem = slotItems[i];
        break;
      }
    }

    if (nextItem) {
      state.equipmentStock[nextItem.id] -= 1;
      surv.equipment[slot] = nextItem.id;
      spawnFloatingText(world, surv.col, surv.row, `Equipado: ${nextItem.name}`, '#e8c47a');
    } else if (currentId) {
      spawnFloatingText(world, surv.col, surv.row, 'Item guardado', '#b6bfb6');
    }

    ui.updateSelection(state.selected, state);
  },
  onSelectBlueprint: (blueprint) => {
    ui.setBuildSheetOpen(false, state.resources);
    state.showGrid = true;
    const init = findInitialPlacementTile(blueprint);
    const initialPath = [{ col: init.col, row: init.row, valid: false, reason: '' }];
    state.placement = {
      blueprint,
      previewPath: initialPath,
      cells: initialPath,
      validCount: 0,
      totalCost: {},
      valid: false,
      reason: '',
      lastDragCol: init.col,
      lastDragRow: init.row,
    };
    recomputePlacementState(state.placement);
    ui.updatePlacementBar(state.placement);
  },
  onConfirmPlacement: () => {
    if (!state.placement || !state.placement.blueprint) return;
    recomputePlacementState(state.placement);
    if (state.placement.validCount <= 0) {
      ui.updatePlacementBar(state.placement);
      return;
    }

    const blueprint = state.placement.blueprint;
    const validCells = state.placement.cells.filter((c) => c.valid);
    spendResources(state.placement.totalCost);

    let maxInt = blueprint.maxIntegrity;
    if (hasTech(state, 'metal_walls') && (blueprint.kind === 'wall' || blueprint.kind === 'gate')) {
      maxInt = Math.round(maxInt * 1.5);
    }

    let lightRad = blueprint.lightRadius || 0;
    let rangeT = blueprint.rangeTiles || 0;
    if (hasTech(state, 'floodlights') && blueprint.kind === 'watchtower') {
      lightRad = Math.round(lightRad * 1.4);
      rangeT = Number((rangeT * 1.25).toFixed(1));
    }
    if (hasTech(state, 'auto_turrets') && blueprint.kind === 'watchtower') {
      rangeT = Number((rangeT + 1.5).toFixed(1));
    }

    let lastBuilt = null;
    for (const cell of validCells) {
      const newStruct = {
        id: `${blueprint.kind}-${++structureCounter}`,
        kind: blueprint.kind,
        name: blueprint.name,
        subtitle: blueprint.subtitle,
        description: blueprint.description,
        col: cell.col,
        row: cell.row,
        width: 1,
        height: 1,
        integrity: maxInt,
        maxIntegrity: maxInt,
        repairable: Boolean(blueprint.repairable),
        isTrap: Boolean(blueprint.isTrap),
        repairCost: blueprint.repairCost || null,
        lightRadius: lightRad,
        rangeTiles: rangeT,
        cycleSeconds: blueprint.cycleSeconds || 0,
        progress: 0,
      };

      world.structures.push(newStruct);
      const tile = world.tiles[cell.row][cell.col];
      tile.structureId = newStruct.id;
      tile.props = [];
      tile.trees = [];
      spawnDustBurst(world, cell.col, cell.row);
      lastBuilt = newStruct;

      if (blueprint.popBonus) {
        state.resources.maxPopulation += blueprint.popBonus;
      }
    }

    sound.playBuildHammer();

    if (blueprint.kind === 'garden' || blueprint.kind === 'rain_collector') {
      ui.completeTutorialStep('food_water');
    }
    if (blueprint.kind === 'wall' || blueprint.kind === 'gate' || blueprint.kind === 'watchtower') {
      ui.completeTutorialStep('defense');
    }

    if (lastBuilt) {
      const msg =
        validCells.length > 1
          ? `${validCells.length}x ${blueprint.name} construídas`
          : blueprint.popBonus
            ? `+${blueprint.popBonus} População Máx.`
            : `${blueprint.name} construída`;
      spawnFloatingText(world, lastBuilt.col, lastBuilt.row, msg, '#e8c47a');
    }

    exitPlacementMode();
    if (lastBuilt) {
      state.selected = { type: 'structure', entity: lastBuilt };
    }
    ui.updateResources(state.resources);
    ui.updateSelection(state.selected, state);
  },
  onCancelPlacement: () => {
    exitPlacementMode();
  },
  onRepairStructure: (struct) => {
    if (!struct.repairable || struct.integrity >= struct.maxIntegrity) return;
    if (!canAfford(state.resources, struct.repairCost)) return;

    spendResources(struct.repairCost);
    struct.integrity = struct.maxIntegrity;
    spawnFloatingText(world, struct.col, struct.row, 'Reparado 100%', '#8fd19e');
    ui.updateResources(state.resources);
    ui.updateSelection(state.selected, state);
  },
  onAssignProfession: (surv, newProfession) => {
    assignSurvivorProfession(surv, newProfession);
    spawnFloatingText(world, surv.col, surv.row, newProfession, '#e8c47a');
    ui.updateSelection(state.selected, state);
    ui.completeTutorialStep('team');
  },
  onStartExpedition: (locationId, survivorIds, includeDog) => {
    // Auto-save antes de enviar expedição
    saveToSlot(state.activeSaveSlot, world, state);
    if (startExpedition(world, state, locationId, survivorIds, includeDog)) {
      ui.renderStrategyContent(state, world);
    }
  },
  onResolveEncounter: (approachId) => {
    const res = resolveExpeditionEncounter(world, state, approachId);
    if (res) {
      const hq = world.structures[0];
      spawnFloatingText(world, hq.col + 0.5, hq.row + 0.5, res.summary, '#e8c47a');
    }
    ui.syncEventModal(state);
    ui.updateResources(state.resources);
    if (ui.strategyOpen && ui.activeStrategyTab === 'map') {
      ui.renderStrategyContent(state, world);
    }
  },
  onResolveBaseEvent: (choiceId) => {
    resolveBaseEventChoice(world, state, choiceId);
    ui.syncEventModal(state);
    ui.updateResources(state.resources);
  },
});

const camera = new TouchCamera(canvas, {
  onTap: (screenX, screenY) => {
    if (state.inMainMenu) return;
    handleTap(screenX, screenY);
  },
  onFirstInteraction: () => {
    ui.hideGestureHint();
    if (!state.inMainMenu) {
      ui.completeTutorialStep('camera');
    }
  },
  isBuildDragMode: () => Boolean(!state.inMainMenu && state.placement && state.placement.blueprint),
  onBuildDragStart: (screenX, screenY) => {
    if (!state.placement || !state.placement.blueprint) return;
    const worldPt = screenToWorld(screenX, screenY, camera, renderer.width, renderer.height);
    const { col, row } = worldToGrid(worldPt.x, worldPt.y);
    const ic = Math.round(col);
    const ir = Math.round(row);
    const freshPath = [{ col: ic, row: ir, valid: false, reason: '' }];
    state.placement.previewPath = freshPath;
    state.placement.cells = freshPath;
    state.placement.lastDragCol = ic;
    state.placement.lastDragRow = ir;
    recomputePlacementState(state.placement);
    ui.updatePlacementBar(state.placement);
  },
  onBuildDragMove: (screenX, screenY) => {
    if (!state.placement || !state.placement.blueprint) return;
    const worldPt = screenToWorld(screenX, screenY, camera, renderer.width, renderer.height);
    const { col, row } = worldToGrid(worldPt.x, worldPt.y);
    const ic = Math.round(col);
    const ir = Math.round(row);
    if (ic === state.placement.lastDragCol && ir === state.placement.lastDragRow) return;
    updatePreviewPathOnDrag(state.placement, ic, ir);
    state.placement.lastDragCol = ic;
    state.placement.lastDragRow = ir;
    ui.updatePlacementBar(state.placement);
  },
  onBuildDragEnd: () => {
    if (!state.placement) return;
    recomputePlacementState(state.placement);
    ui.updatePlacementBar(state.placement);
  },
});

// Centraliza inicialmente na Casa na Árvore
{
  const hq = world.structures[0];
  const pos = gridToWorld(hq.col + (hq.width - 1) * 0.5, hq.row + (hq.height - 1) * 0.5);
  camera.x = pos.x;
  camera.y = pos.y - 18;
  camera.hasInteracted = false;
}

function handleTap(screenX, screenY) {
  const worldPt = screenToWorld(screenX, screenY, camera, renderer.width, renderer.height);

  if (ui.strategyOpen) {
    ui.setStrategyOpen(false);
    return;
  }

  if (ui.sheetOpen) {
    ui.setBuildSheetOpen(false, state.resources);
    if (!state.placement) state.showGrid = false;
    return;
  }

  if (state.placement && state.placement.blueprint) {
    const { col, row } = worldToGrid(worldPt.x, worldPt.y);
    const ic = Math.round(col);
    const ir = Math.round(row);
    const freshPath = [{ col: ic, row: ir, valid: false, reason: '' }];
    state.placement.previewPath = freshPath;
    state.placement.cells = freshPath;
    state.placement.lastDragCol = ic;
    state.placement.lastDragRow = ir;
    recomputePlacementState(state.placement);
    ui.updatePlacementBar(state.placement);
    return;
  }

  let closestSurv = null;
  let closestDist = 24 / Math.min(camera.zoom, 1.3);

  for (const surv of world.survivors) {
    if (surv.onExpedition) continue;
    const pos = gridToWorld(surv.col, surv.row);
    const d = Math.hypot(worldPt.x - pos.x, worldPt.y - (pos.y - 10));
    if (d < closestDist) {
      closestDist = d;
      closestSurv = surv;
    }
  }

  if (closestSurv) {
    state.selected = { type: 'survivor', entity: closestSurv };
    ui.updateSelection(state.selected, state);
    ui.completeTutorialStep('team');
    return;
  }

  // Verifica toque no Cão de Guarda ("Koda")
  if (world.dog && !world.dog.onExpedition) {
    const dPos = gridToWorld(world.dog.col, world.dog.row);
    if (Math.hypot(worldPt.x - dPos.x, worldPt.y - (dPos.y - 6)) < 24 / Math.min(camera.zoom, 1.3)) {
      state.selected = { type: 'dog', entity: world.dog };
      ui.updateSelection(state.selected, state);
      return;
    }
  }

  const hq = world.structures[0];
  const hqPos = gridToWorld(hq.col + (hq.width - 1) * 0.5, hq.row + (hq.height - 1) * 0.5);
  if (
    Math.abs(worldPt.x - hqPos.x) < 42 &&
    worldPt.y < hqPos.y + 18 &&
    worldPt.y > hqPos.y - 92
  ) {
    state.selected = { type: 'structure', entity: hq };
    ui.updateSelection(state.selected, state);
    return;
  }

  const { col, row } = worldToGrid(worldPt.x, worldPt.y);
  const ic = Math.round(col);
  const ir = Math.round(row);

  if (ic >= 0 && ir >= 0 && ic < world.size && ir < world.size) {
    const tile = world.tiles[ir][ic];
    if (tile.structureId) {
      const struct = world.structures.find((s) => s.id === tile.structureId);
      if (struct) {
        state.selected = { type: 'structure', entity: struct };
        ui.updateSelection(state.selected, state);
        return;
      }
    }
  }

  state.selected = null;
  ui.updateSelection(null, state);
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    e.preventDefault();
    state.speed = state.speed === 0 ? 1 : 0;
    ui.updateSpeedButtons(state.speed);
  } else if (e.key === '1') {
    state.speed = 1;
    ui.updateSpeedButtons(1);
  } else if (e.key === '2') {
    state.speed = 2;
    ui.updateSpeedButtons(2);
  } else if (e.key === 'Escape') {
    if (state.placement) {
      exitPlacementMode();
    } else if (ui.strategyOpen) {
      ui.setStrategyOpen(false);
    } else if (ui.sheetOpen) {
      ui.setBuildSheetOpen(false, state.resources);
      state.showGrid = false;
    } else {
      state.selected = null;
      ui.updateSelection(null, state);
    }
  }
});

window.addEventListener('resize', () => {
  renderer.resize();
});

// Inicializa HUD e Menu Principal Vivo
ui.setTutorialSettingChecked(state.tutorialEnabled);
ui.updateResources(state.resources);
ui.updateSpeedButtons(state.speed);
ui.updateClock(state.day, state.dayFraction);
ui.updateLawIndicator(state.day >= state.nextLawDay);
ui.setMainMenuOpen(true, getActiveSlotSummary());

let lastTime = performance.now();
let elapsed = 0;
let uiSyncAccumulator = 0;
let prevResearchId = null;
let prevExpeditionPhase = null;

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  elapsed += dt;
  uiSyncAccumulator += dt;

  if (state.inMainMenu) {
    // Cenário vivo em tempo real no fundo com panorâmica suave ao redor da Casa na Árvore
    const hq = world.structures[0];
    const hqPos = gridToWorld(hq.col + (hq.width - 1) * 0.5, hq.row + (hq.height - 1) * 0.5);
    camera.x = hqPos.x + Math.cos(elapsed * 0.14) * 58;
    camera.y = hqPos.y - 18 + Math.sin(elapsed * 0.14) * 26;
    state.dayFraction = 0.88; // Noite atmosférica com fogueira, faíscas e janela quente
    state.lastWaveDay = state.day; // Não dispara hordas enquanto estiver no Menu Principal
    updateSimulation(world, state, dt * 0.45);
    sound.updateAmbient(0.75, elapsed);
    renderer.render(world, camera, state, elapsed, dt);
    requestAnimationFrame(frame);
    return;
  }

  // Pausa suavemente o avanço do mundo enquanto um evento narrativo/encontro/menu de pausa está aberto
  const modalBlocking =
    state.pauseMenuOpen ||
    Boolean(state.activeBaseEvent) ||
    Boolean(state.expedition && state.expedition.phase === 'encounter');

  if (!modalBlocking) {
    updateSimulation(world, state, dt);
  }

  // Auto-save automático a cada amanhecer
  if (state.day > state.lastAutoSaveDay && state.dayFraction >= TIME_PHASES.dayStart) {
    state.lastAutoSaveDay = state.day;
    if (saveToSlot(state.activeSaveSlot, world, state)) {
      const hq = world.structures[0];
      spawnFloatingText(world, hq.col + 0.5, hq.row + 0.5, 'Auto-save concluído', '#9ec48e');
    }
  }
  camera.update(dt);
  ui.updateClock(state.day, state.dayFraction);
  ui.syncResearchProgress(state);
  ui.syncEventModal(state);
  ui.syncGuideVisibility(state.day);

  // Modula vento ambiente noturno conforme escuridão do ciclo dia/noite
  const lightingNow = renderer.getLightingState(state.dayFraction);
  sound.updateAmbient(lightingNow.darkness, elapsed);

  // Alerta pulsante vermelho nas bordas se um Portão (ou barricada) estiver abaixo de 30% de vida
  const criticalGate = world.structures.some(
    (s) =>
      (s.kind === 'gate' || s.kind === 'wall' || s.kind === 'watchpost') &&
      s.maxIntegrity > 0 &&
      s.integrity / s.maxIntegrity < 0.3
  );
  ui.setDangerEdgeActive(criticalGate);

  const curResearchId = state.activeResearch ? state.activeResearch.id : null;
  if (curResearchId !== prevResearchId) {
    prevResearchId = curResearchId;
    if (ui.strategyOpen && ui.activeStrategyTab === 'research') {
      ui.renderStrategyContent(state, world);
    }
  }

  const curExpPhase = state.expedition ? state.expedition.phase : null;
  if (curExpPhase !== prevExpeditionPhase) {
    prevExpeditionPhase = curExpPhase;
    if (ui.strategyOpen && ui.activeStrategyTab === 'map') {
      ui.renderStrategyContent(state, world);
    }
  }

  if (uiSyncAccumulator >= 0.35) {
    uiSyncAccumulator = 0;
    ui.updateResources(state.resources);
    ui.updateLawIndicator(state.day >= state.nextLawDay);
    ui.updateMapIndicator(Boolean(state.expedition && state.expedition.phase === 'encounter'));

    if (state.selected) {
      ui.updateSelection(state.selected, state);
    }
    if (state.placement && state.placement.blueprint) {
      recomputePlacementState(state.placement);
      ui.updatePlacementBar(state.placement);
    }
  }

  renderer.render(world, camera, state, elapsed, dt);
  requestAnimationFrame(frame);

// Registra Service Worker para PWA Offline (apenas em HTTP/HTTPS / GitHub Pages)
if (
  'serviceWorker' in navigator &&
  (location.protocol === 'https:' || location.protocol === 'http:')
) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./service-worker.js').catch(() => {});
  });
}
}

requestAnimationFrame(frame);

// Registra Service Worker para PWA Offline (apenas em HTTP/HTTPS / GitHub Pages)
if (
  'serviceWorker' in navigator &&
  (location.protocol === 'https:' || location.protocol === 'http:')
) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./service-worker.js').catch(() => {});
  });
}


})();
