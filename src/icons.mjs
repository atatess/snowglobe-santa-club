import fs from 'node:fs'
import sharp from 'sharp'
// Rasterize the existing Snowglobe illustration with room for Android launcher masks.
const mark = fs
  .readFileSync('public/mark.svg', 'utf8')
  .replace(/^<svg[^>]*>/, '')
  .replace('</svg>', '')
for (const [file, size, pad] of [
  ['app-192', 192, 28],
  ['app-512', 512, 28],
  ['maskable-512', 512, 58],
  ['apple-touch-icon', 180, 32],
]) {
  const artwork = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">
 <defs><radialGradient id="night" cy=".4" r=".71"><stop stop-color="#437ac8"/><stop offset="1" stop-color="#081b45"/></radialGradient></defs>
 <rect width="512" height="512" fill="url(#night)"/>
 <g fill="#ffda77"><path d="M76 74l6 19 19 6-19 6-6 19-6-19-19-6 19-6zM424 385l6 21 20 6-20 5-6 21-6-21-21-5 21-6z"/></g>
 <g fill="#d7f4ff"><circle cx="66" cy="361" r="7"/><circle cx="417" cy="79" r="9"/><circle cx="374" cy="48" r="4"/><circle cx="89" cy="406" r="4"/></g>
 <g transform="translate(${pad} ${pad}) scale(${(512 - 2 * pad) / 56})">${mark}</g></svg>`
  await sharp(Buffer.from(artwork))
    .png()
    .toFile('public/' + file + '.png')
}
