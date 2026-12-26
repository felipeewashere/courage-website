// Adds a game to the site, or records its menu again after an update:
//   npm run add-game -- <key> "One line about it"
// <key> is its folder in Games/. Needs the whole Courage Hub folder: it runs the real hub offline to record the menu and
// takes the Roblox universe id from Template/scripts/build-all.mjs.
import fs from 'node:fs'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const at = (p) => fileURLToPath(new URL(p, import.meta.url))
const stop = (why) => { console.error(why); process.exit(1) }
const [slug, about] = process.argv.slice(2), list = at('../src/games.json')
if (!slug || !fs.existsSync(at(`../../Courage Hub/Games/${slug}`))) stop(`No folder Games/${slug ?? '<key>'}. Use: npm run add-game -- <key> "One line about it"`)
const games = JSON.parse(fs.readFileSync(list, 'utf8')), old = games.find((g) => g.slug === slug)
const universe = old?.universe ?? +fs.readFileSync(at('../../Courage Hub/Template/scripts/build-all.mjs'), 'utf8').match(new RegExp(`^\\s*${slug}: (\\d+)`, 'm'))?.[1]
if (!universe) stop(`${slug} has no universe id in Template/scripts/build-all.mjs yet. Add it there first.`)
if (!old && !about) stop('A new game needs its line: npm run add-game -- ' + slug + ' "One line about it"')

const run = (...args) => { if (spawnSync(process.execPath, args, { stdio: 'inherit' }).status) stop('Stopped: nothing was added.') }
run(at('../../Courage Hub/Template/tools/script-ui/run.mjs'), slug)
if (old) { if (about) old.about = about } else games.unshift({ slug, universe, about }) // a new game goes first
fs.writeFileSync(list, `[\n${games.map((g) => '  ' + JSON.stringify(g)).join(',\n')}\n]\n`)
run(at('build-ui.mjs'))
run(at('fetch-data.mjs'))
