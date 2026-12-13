import {
  BASE_EVENTS,
  DAY_DURATION_SECONDS,
  DIFFICULTY_PRESETS,
  ENEMY_TYPES,
  RED_MOON_INTERVAL,
  REGIONAL_LOCATIONS,
  TECH_TREE,
  TIME_PHASES,
  TILE_TYPES,
  WAVE_DIRECTIONS,
} from './config.js';
import { gridToWorld } from './iso.js';

let enemyIdSeq = 1;
let recruitSeq = 7;

export function generateRegionalMap(seed = 2049) {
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

export function startExpedition(world, state, locationId, survivorIds, includeDog) {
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

export function resolveExpeditionEncounter(world, state, approachId) {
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

export function resolveBaseEventChoice(world, state, choiceId) {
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

export function isRedMoonDay(day) {
  return day > 0 && day % RED_MOON_INTERVAL === 0;
}

export function isRedMoonTomorrow(day) {
  return day > 0 && (day + 1) % RED_MOON_INTERVAL === 0;
}

export function chooseWaveDirections(day) {
  if (isRedMoonDay(day)) {
    return WAVE_DIRECTIONS.slice(); // Múltiplas direções na Lua Vermelha
  }
  const idx = (day * 3 + 1) % WAVE_DIRECTIONS.length;
  return [WAVE_DIRECTIONS[idx]];
}

export function spawnNightWave(world, state) {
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

export function getDayPhase(dayFraction) {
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

export function formatClock(dayFraction) {
  const totalMinutes = Math.floor(dayFraction * 24 * 60) % (24 * 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = (Math.floor(totalMinutes / 5) * 5) % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

export function hasTech(state, techId) {
  return Boolean(state.unlockedTechs && state.unlockedTechs.includes(techId));
}

export function hasLaw(state, lawId) {
  return Boolean(state.activeLaws && state.activeLaws.includes(lawId));
}

export function spawnDustBurst(world, col, row) {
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

export function spawnFloatingText(world, col, row, text, color = '#e8c47a') {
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

export function applyTechEffectToWorld(world, techId) {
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

export function computeSurvivorMood(surv, isNight) {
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

export function assignSurvivorProfession(surv, newProfession) {
  surv.profession = newProfession;
  surv.isGuard = newProfession === 'Guarda';
  surv.aiState = 'idle';
  surv.aiTimer = 0.2;
  surv.workTargetId = null;
  surv.activity = `Reatribuído para ${newProfession}`;
}

export function updateSimulation(world, state, dt) {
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
