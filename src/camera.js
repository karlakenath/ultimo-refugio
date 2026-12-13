import { CAMERA_LIMITS, MAP_SIZE, TILE_WIDTH, TILE_HEIGHT } from './config.js';
import { gridToWorld, screenToWorld } from './iso.js';

export class TouchCamera {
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
