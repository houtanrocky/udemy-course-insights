// Promotional artwork only. Screenshots come from scripts/capture-screenshots.mjs.
const fs = require('node:fs/promises');
const path = require('node:path');
const sharp = require('sharp');

function promo(width, height, icon) {
  const small = width === 440;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs><linearGradient id="bg" x2="1" y2="1"><stop stop-color="#35205d"/><stop offset="1" stop-color="#6840c6"/></linearGradient></defs>
  <rect width="${width}" height="${height}" fill="url(#bg)"/>
  <circle cx="${width * .92}" cy="${height * .14}" r="${height * .85}" fill="none" stroke="#ffffff" stroke-opacity=".06" stroke-width="1"/>
  <circle cx="${width * .92}" cy="${height * .14}" r="${height * .63}" fill="none" stroke="#ffffff" stroke-opacity=".08" stroke-width="1"/>
  <g transform="translate(${small ? 27 : 82} ${small ? 20 : 72}) scale(${small ? .65 : 1})">${icon}</g>
  <g fill="#fff" font-family="Segoe UI,Arial,sans-serif">
    <text x="${small ? 34 : 90}" y="${small ? 127 : 250}" font-size="${small ? 12 : 19}" letter-spacing="2" fill="#d7c7f7">UDEMY COURSE INSIGHTS</text>
    <text x="${small ? 32 : 86}" y="${small ? 170 : 325}" font-size="${small ? 32 : 64}" font-weight="700" letter-spacing="-1">Every course</text>
    <text x="${small ? 32 : 86}" y="${small ? 208 : 398}" font-size="${small ? 32 : 64}" font-weight="700" letter-spacing="-1">has a beginning.</text>
    <text x="${small ? 34 : 90}" y="${small ? 246 : 460}" font-size="${small ? 13 : 23}" fill="#ded2f4">Find its original creation date.</text>
  </g>
  ${small ? '' : `<g transform="translate(895 130)"><rect width="360" height="310" rx="24" fill="#f8f5ff"/><text x="30" y="55" font-family="Segoe UI,Arial" font-size="12" letter-spacing="2" fill="#6b499a">COURSE TIMELINE</text><path d="M35 105v124" stroke="#d5c7eb" stroke-width="2"/><circle cx="35" cy="105" r="7" fill="#6840c6"/><circle cx="35" cy="229" r="6" fill="#f8f5ff" stroke="#a48dce" stroke-width="3"/><text x="58" y="110" font-family="Segoe UI,Arial" font-size="23" font-weight="650" fill="#5730a2">Originally created</text><rect x="58" y="132" width="205" height="13" rx="6" fill="#b59bdc"/><text x="58" y="234" font-family="Segoe UI,Arial" font-size="21" fill="#736384">Last updated</text><rect x="58" y="254" width="160" height="10" rx="5" fill="#d8cce9"/></g>`}
  </svg>`;
}

async function main() {
  const directory = path.join(__dirname, 'store-assets');
  const icon = await fs.readFile(path.join(__dirname, 'public/icons/icon.svg'), 'utf8');
  await fs.mkdir(directory, { recursive: true });
  for (const [name, width, height] of [['small-promo-tile', 440, 280], ['marquee-promo-tile', 1400, 560]]) {
    const svg = promo(width, height, icon);
    await fs.writeFile(path.join(directory, `${name}.svg`), svg);
    await sharp(Buffer.from(svg)).flatten({ background: '#35205d' }).removeAlpha().png().toFile(path.join(directory, `${name}.png`));
  }
  await fs.copyFile(path.join(__dirname, 'public/icons/icon128.png'), path.join(directory, 'store-icon.png'));
  console.log('Generated store icon, 440×280 promo, and 1400×560 marquee.');
}
main().catch(error => { console.error(error); process.exitCode = 1; });
