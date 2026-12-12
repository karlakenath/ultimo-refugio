export const MAP_SIZE = 28;
export const TILE_WIDTH = 64;
export const TILE_HEIGHT = 32;

export const CAMERA_LIMITS = {
  minZoom: 0.55,
  maxZoom: 2.2,
  defaultZoomMobile: 0.95,
  defaultZoomTablet: 1.15,
};

export const INITIAL_RESOURCES = {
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

export const DIFFICULTY_PRESETS = {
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
export const DAY_DURATION_SECONDS = 96;

// Frações do dia (0.0 = 00:00, 0.25 = 06:00, 0.5 = 12:00, 0.75 = 18:00)
export const TIME_PHASES = {
  dawnStart: 0.22,
  dayStart: 0.30,
  duskStart: 0.74,
  nightStart: 0.83,
};

export const TILE_TYPES = {
  CLEARING_GRASS: 'clearing_grass',
  CLEARING_DIRT: 'clearing_dirt',
  CLEARING_PATH: 'clearing_path',
  FOREST_EDGE: 'forest_edge',
  DENSE_FOREST: 'dense_forest',
  ROCK: 'rock',
};

export const PROFESSIONS = ['Construtor', 'Médico', 'Guarda', 'Coletor'];

export const BUILDING_CATALOG = [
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
export const RED_MOON_INTERVAL = 5;

export const ENEMY_TYPES = {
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

export const WAVE_DIRECTIONS = [
  { id: 'Norte', label: 'Norte', dCol: -1, dRow: -1 },
  { id: 'Leste', label: 'Leste', dCol: 1, dRow: -1 },
  { id: 'Sul', label: 'Sul', dCol: 1, dRow: 1 },
  { id: 'Oeste', label: 'Oeste', dCol: -1, dRow: 1 },
];

// ===== MAPA REGIONAL PROCEDURAL (EXPEDIÇÕES) =====
export const REGIONAL_LOCATIONS = [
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

export const TACTICAL_APPROACHES = [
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
export const BASE_EVENTS = [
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
export const EQUIPMENT_CATALOG = [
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
export const TECH_TREE = [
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
export const LAW_COOLDOWN_DAYS = 3;

export const COLONY_LAWS = [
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
