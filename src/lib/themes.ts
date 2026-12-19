// The hub's own colour schemes (Library/src/Theme.lua): background, panel, accent, outline, text. Everything else the site
// and the menu preview use is mixed from these five in styles.css, the way the library does it.
type Scheme = [bg: string, main: string, accent: string, line: string, ink: string]
export const schemes: Record<string, Scheme> = {
  Courage: ['#0d0a18', '#151126', '#9654ff', '#342b5c', '#f0eefc'],
  Midnight: ['#0a0c14', '#111420', '#5882ff', '#262e4a', '#e8eeff'],
  Rose: ['#160a10', '#22111a', '#ff5c96', '#54283c', '#ffeef4'],
  Emerald: ['#08100e', '#0e1a16', '#34d399', '#1e3e34', '#e8faf3'],
  Sunset: ['#160c0a', '#221410', '#ff8a4c', '#543226', '#fff1e8'],
  Ocean: ['#080e16', '#0d1724', '#38bdf8', '#1e3854', '#e6f4ff'],
  Blood: ['#100808', '#1c0e0e', '#ef4444', '#4a2020', '#ffecec'],
  Gold: ['#0e0c06', '#18150c', '#facc15', '#463c1c', '#fffae6'],
  Mono: ['#0a0a0a', '#121212', '#ebebeb', '#323232', '#fafafa'],
  Dracula: ['#21222c', '#282a36', '#bd93f9', '#44475a', '#f8f8f2'],
  'Tokyo Night': ['#1a1b26', '#24283b', '#7aa2f7', '#414868', '#c0caf5'],
  Catppuccin: ['#181825', '#1e1e2e', '#cba6f7', '#45475a', '#cdd6f4'],
  Light: ['#f6f4fb', '#ffffff', '#7f3fec', '#d9d2ec', '#1a1430'],
}
/** Offered in the top bar, after Light, Dark (= Courage) and System. The menu preview has all of the hub's. */
export const siteThemes = ['Midnight', 'Ocean', 'Emerald', 'Rose', 'Sunset', 'Blood', 'Mono']

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
/** A scheme as the CSS variables the stylesheets start from. `--on` is the text colour that reads on the accent. */
export function schemeVars(name: string) {
  const [bg, main, accent, line, ink] = schemes[name] ?? schemes.Courage, [r, g, b] = rgb(accent)
  return { '--bg': bg, '--main': main, '--accent': accent, '--line': line, '--ink': ink, '--on': r * 0.3 + g * 0.59 + b * 0.11 > 150 ? '#12101a' : '#ffffff' }
}
/** A hex colour as 0..1 numbers, for the shader. */
export const glColor = (hex: string) => rgb(hex).map((v) => v / 255)
