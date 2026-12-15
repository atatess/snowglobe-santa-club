import './src/icons.mjs'
import fs from 'node:fs'
import { build } from 'esbuild'
fs.writeFileSync(
  'lib/index-html.js',
  'export default ' + JSON.stringify(fs.readFileSync('src/index.html', 'utf8')),
)
for (const [font, weight] of [
  ['lilita-one', 400],
  ['nunito', 700],
  ['nunito', 900],
  ['caveat', 700],
]) {
  for (const range of ['latin', 'latin-ext']) {
    const name = font + '-' + range + '-' + weight + '-normal.woff2'
    const file = 'node_modules/@fontsource/' + font + '/files/' + name
    if (fs.existsSync(file)) fs.copyFileSync(file, 'public/' + name)
  }
}
await build({
  entryPoints: ['src/app.js', 'src/globe.js'],
  outdir: 'public',
  bundle: true,
  format: 'esm',
  minify: true,
  target: ['safari16', 'chrome100', 'firefox110'],
  splitting: true,
  external: ['/globe.js'],
})
