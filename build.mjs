import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const ORDER = [
  'src/config.js',
  'src/iso.js',
  'src/audio.js',
  'src/save.js',
  'src/mapGen.js',
  'src/simulation.js',
  'src/camera.js',
  'src/renderer.js',
  'src/ui.js',
  'src/main.js',
];

const parts = [
  '// Gerado automaticamente por build.mjs — permite abrir index.html direto (file://) ou via servidor HTTP',
  '(function () {',
  '  "use strict";',
];

for (const rel of ORDER) {
  const full = path.join(__dirname, rel);
  let code = fs.readFileSync(full, 'utf8');
  // Remove import statements e transforma export em declarações locais dentro da IIFE
  code = code
    .replace(/^\s*import\s+[\s\S]*?from\s+['"][^'"]+['"];\s*$/gm, '')
    .replace(/^\s*export\s+(?=(const|let|var|function|class)\b)/gm, '');

  parts.push(`\n  // ===== ${rel} =====\n${code}`);
}

parts.push('\n})();\n');

const outPath = path.join(__dirname, 'bundle.js');
fs.writeFileSync(outPath, parts.join('\n'), 'utf8');
console.log(`Bundle gerado em ${outPath}`);
