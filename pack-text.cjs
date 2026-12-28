const fs = require('fs');
const path = require('path');

const source = path.join(__dirname, 'game-text.json');
const target = path.join(__dirname, 'game-text-data.js');
const data = JSON.parse(fs.readFileSync(source, 'utf8'));
fs.writeFileSync(
  target,
  `window.GAME_TEXT_DATA=${JSON.stringify(data)};\n`,
  'utf8'
);
console.log(`Generated ${path.basename(target)} from ${path.basename(source)}.`);
