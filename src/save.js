const SLOT_PREFIX = 'ultimo_refugio_save_slot_';
const ACTIVE_SLOT_KEY = 'ultimo_refugio_active_slot';
export const SAVE_VERSION = 1;
export const SAVE_SLOTS = [1, 2, 3];

function hasStorage() {
  try {
    return typeof localStorage !== 'undefined' && localStorage !== null;
  } catch {
    return false;
  }
}

export function getActiveSaveSlot() {
  if (!hasStorage()) return 1;
  const v = Number(localStorage.getItem(ACTIVE_SLOT_KEY));
  return SAVE_SLOTS.includes(v) ? v : 1;
}

export function setActiveSaveSlot(slot) {
  if (!hasStorage() || !SAVE_SLOTS.includes(slot)) return;
  localStorage.setItem(ACTIVE_SLOT_KEY, String(slot));
}

export function serializeGameState(world, state) {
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

export function applyLoadedSave(world, state, data) {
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

export function saveToSlot(slot, world, state) {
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

export function loadFromSlot(slot, world, state) {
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

export function getSlotSummaries() {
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

export function exportSaveJson(world, state) {
  return JSON.stringify(serializeGameState(world, state), null, 2);
}

export function importSaveJson(rawJson, world, state) {
  try {
    const data = JSON.parse(rawJson);
    return applyLoadedSave(world, state, data);
  } catch {
    return false;
  }
}
