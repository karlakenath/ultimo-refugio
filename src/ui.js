import {
  BUILDING_CATALOG,
  COLONY_LAWS,
  EQUIPMENT_CATALOG,
  PROFESSIONS,
  TACTICAL_APPROACHES,
  TECH_TREE,
} from './config.js';
import { formatClock, getDayPhase, isRedMoonDay, isRedMoonTomorrow } from './simulation.js';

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

export function canAfford(resources, cost) {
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

export class GameUI {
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
