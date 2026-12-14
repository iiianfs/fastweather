// Generates light-mode versions of the Meteocons weather icons.
//
// The "fill" Meteocons draw clouds almost white (#F3F7FE → #E6EFFC), which looks great
// on dark backgrounds and disappears on light ones. This script copies every icon from
// assets/weather-icons/ into assets/weather-icons/light/, swapping only the cloud and fog
// colors for darker blue-grays. Sun, moon, rain, snow and lightning keep their colors.
//
// Run it again after adding or updating icons:
//   node scripts/make-light-icons.js

const fs = require('fs');
const path = require('path');

const SOURCE_DIR = path.join(__dirname, '..', 'assets', 'weather-icons');
const TARGET_DIR = path.join(SOURCE_DIR, 'light');

// original color → light-mode color (compared case-insensitively)
const COLOR_MAP = {
  '#F3F7FE': '#D5DEEA', // cloud gradient, top
  '#E6EFFC': '#A9B8CB', // cloud gradient, bottom + cloud outline
  '#E2E8F0': '#A9B8CB', // fog lines
};

fs.mkdirSync(TARGET_DIR, { recursive: true });

const files = fs.readdirSync(SOURCE_DIR).filter((name) => name.endsWith('.svg'));
for (const name of files) {
  let svg = fs.readFileSync(path.join(SOURCE_DIR, name), 'utf8');
  for (const [from, to] of Object.entries(COLOR_MAP)) {
    svg = svg.replace(new RegExp(from, 'gi'), to);
  }
  fs.writeFileSync(path.join(TARGET_DIR, name), svg);
}

// Meteocons is MIT licensed: the license must travel with the icons.
fs.copyFileSync(path.join(SOURCE_DIR, 'LICENSE'), path.join(TARGET_DIR, 'LICENSE'));

console.log(`Wrote ${files.length} light-mode icons to ${path.relative(process.cwd(), TARGET_DIR)}`);
