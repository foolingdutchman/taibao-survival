const fs = require('fs');
const path = require('path');

const source = path.join(__dirname, 'game-text.json');
const target = path.join(__dirname, 'game-text-data.js');
let timer;

function generate() {
  try {
    const data = JSON.parse(fs.readFileSync(source, 'utf8'));
    fs.writeFileSync(
      target,
      `window.GAME_TEXT_DATA=${JSON.stringify(data)};\n`,
      'utf8'
    );
    console.log(`${new Date().toLocaleTimeString()} Generated ${path.basename(target)}.`);
  } catch (error) {
    console.error(`Unable to generate ${path.basename(target)}:`, error.message);
    if (!process.argv.includes('--watch')) process.exitCode = 1;
  }
}

generate();

if (process.argv.includes('--watch')) {
  console.log(`Watching ${path.basename(source)} for changes. Press Ctrl+C to stop.`);
  fs.watch(source, () => {
    clearTimeout(timer);
    timer = setTimeout(generate, 100);
  });
}
