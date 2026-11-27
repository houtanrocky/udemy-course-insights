const fs = require('node:fs/promises');
const path = require('node:path');
const sharp = require('sharp');
const { icon } = require('./scripts/brand.cjs');

async function main() {
  await fs.mkdir(path.join(__dirname, 'public/icons'), { recursive: true });
  await fs.writeFile(path.join(__dirname, 'public/icons/icon.svg'), icon);
  for (const size of [16, 32, 48, 128]) {
    await sharp(Buffer.from(icon)).resize(size, size).png().toFile(path.join(__dirname, `public/icons/icon${size}.png`));
  }
  console.log('Generated course-date calendar/play mark at 16, 32, 48 and 128px.');
}
main().catch(error => { console.error(error); process.exitCode = 1; });
