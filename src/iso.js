import { TILE_WIDTH, TILE_HEIGHT } from './config.js';

/**
 * Converte coordenadas da grade (col, row) em coordenadas de mundo 2D isométricas
 * (centro do losango do tile).
 */
export function gridToWorld(col, row) {
  return {
    x: (col - row) * (TILE_WIDTH * 0.5),
    y: (col + row) * (TILE_HEIGHT * 0.5),
  };
}

/**
 * Converte coordenadas de mundo isométrico para coordenadas fracionárias da grade.
 */
export function worldToGrid(worldX, worldY) {
  const halfW = TILE_WIDTH * 0.5;
  const halfH = TILE_HEIGHT * 0.5;
  const col = (worldX / halfW + worldY / halfH) * 0.5;
  const row = (worldY / halfH - worldX / halfW) * 0.5;
  return { col, row };
}

/**
 * Converte coordenadas de tela (CSS pixels) em coordenadas de mundo usando o estado da câmera.
 */
export function screenToWorld(screenX, screenY, camera, viewportW, viewportH) {
  return {
    x: (screenX - viewportW * 0.5) / camera.zoom + camera.x,
    y: (screenY - viewportH * 0.5) / camera.zoom + camera.y,
  };
}

/**
 * Converte coordenadas de mundo em coordenadas de tela (CSS pixels).
 */
export function worldToScreen(worldX, worldY, camera, viewportW, viewportH) {
  return {
    x: (worldX - camera.x) * camera.zoom + viewportW * 0.5,
    y: (worldY - camera.y) * camera.zoom + viewportH * 0.5,
  };
}
