const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = __dirname;
const output = path.join(root, 'douyin-game', 'assets', 'packed');
const scriptOrder = [
  'art-assets.js',
  'animals-art.js',
  'shelter-art.js',
  'environment-art.js',
  'mountains-art.js',
  'update-art.js',
  'update-art-1.js',
  'update-art-2.js',
  'update-art-3.js'
];
const groups = ['GAME_ART', 'GAME_ANIMAL_ART', 'GAME_SHELTER_ART', 'GAME_UPDATE_ART'];
const context = { window: {}, console };

vm.createContext(context);
for (const file of scriptOrder) {
  vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), context, { filename: file });
}

fs.rmSync(output, { force: true, recursive: true });
fs.mkdirSync(output, { recursive: true });

const assignments = [];
for (const group of groups) {
  const values = context.window[group] || {};
  assignments.push(`window.${group}=window.${group}||{};`);
  for (const [key, source] of Object.entries(values)) {
    if (typeof source !== 'string' || !source.startsWith('data:')) continue;
    const match = source.match(/^data:([^;]+);base64,(.*)$/);
    if (!match) continue;
    const extension = {
      'image/png': 'png',
      'image/jpeg': 'jpg',
      'image/webp': 'webp'
    }[match[1]] || 'bin';
    const fileName = `${key}.${extension}`;
    fs.writeFileSync(path.join(output, fileName), Buffer.from(match[2], 'base64'));
    assignments.push(`window.${group}[${JSON.stringify(key)}]=${JSON.stringify(`assets/packed/${fileName}`)};`);
  }
}

fs.writeFileSync(path.join(root, 'douyin-game', 'art-data.js'), assignments.join('\n') + '\n');
console.log(`Generated Douyin art manifest with ${fs.readdirSync(output).length} images.`);
