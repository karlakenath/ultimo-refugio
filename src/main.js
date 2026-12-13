import { SoundEngine } from './audio.js';
import {
  exportSaveJson,
  getActiveSaveSlot,
  getSlotSummaries,
  importSaveJson,
  loadFromSlot,
  saveToSlot,
} from './save.js';
import {
  CAMERA_LIMITS,
  DIFFICULTY_PRESETS,
  EQUIPMENT_CATALOG,
  INITIAL_RESOURCES,
  LAW_COOLDOWN_DAYS,
  TIME_PHASES,
  TILE_TYPES,
} from './config.js';
import { gridToWorld, screenToWorld, worldToGrid } from './iso.js';
import { generateWorld } from './mapGen.js';
import { TouchCamera } from './camera.js';
import { IsoRenderer } from './renderer.js';
import {
  assignSurvivorProfession,
  chooseWaveDirections,
  generateRegionalMap,
  hasTech,
  resolveBaseEventChoice,
  resolveExpeditionEncounter,
  spawnDustBurst,
  spawnFloatingText,
  startExpedition,
  updateSimulation,
} from './simulation.js';
import { canAfford, GameUI } from './ui.js';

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
