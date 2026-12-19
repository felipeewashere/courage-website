# Courage Hub website

Vite + React, static build for GitHub Pages, Supabase for the lists and the admin panel.

```
npm install
npm run dev      # http://localhost:5173
npm run build    # dist/
```

## Things you fill in

- **Prices:** `src/config.ts` `plans`. `eur` is only what the site shows; the SellAuth shop decides what is charged, so change both. Purchase asks for an email and opens a SellAuth Checkout Link (free, no API) built from `shop`, `product` and `variant`.
- **Questions and answers:** `src/config.ts` `faq`.
- **Games:** `src/games.json`, in the order they are listed: key, Roblox universe id, one line about it, and `name` if the menu's own name is not the right one.
- **Loader text:** `src/config.ts` `loadstring`. Empty hides it.
- **Christmas look:** `christmas` in `src/config.ts`. `false` removes the lights and snowflakes and swaps the cat's Santa hat for its beanie.
- **Terms and privacy:** `src/pages/Static.tsx`. The privacy page is a draft, read it before launch.

## Database (Supabase)

Without env vars the site shows built-in starter data (`src/lib/data.ts`) and `/admin` shows setup steps.

1. Create a project, run `supabase/migrations/0001_init.sql` in the SQL editor.
2. Copy `.env.example` to `.env.local`, fill in the URL and anon key.
3. Authentication > Users: create your login. Then in SQL:
   `insert into public.admins (user_id) select id from auth.users where email = 'you@example.com';`
4. Turn off new sign-ups (Authentication > Sign In / Providers).
5. Open `/admin`, sign in, press "import the starter data".

Visitors can only read published rows. Writes need a signed-in user who is in `admins` (row level security).

## Deploy

Live at getcourage.org from github.com/felipeewashere/courage-website: copy this folder into a clone of it and push to `main`.
The old domain getlucid.cc is served by github.com/felipeewashere/getlucid-redirect, which sends every link to the same page on getcourage.org.
That repo is public, so `PLAN.md` and `HIGGSFIELD_PROMPT.md` stay out of it.

`.github/workflows/pages.yml` builds and publishes to GitHub Pages when `Website/` is the root of its own repo.
Stock on the plans: repo secret `SELLAUTH_API_KEY`, a restricted SellAuth key with Products = View and nothing else. Without it no stock is shown. Refreshed every hour.
Set repo variables `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `SITE_BASE=/` if you use a custom domain.

## Games and their menus

Add a game, or record its menu again after an update (in `Website/`):

```
npm run add-game -- <key> "One line about it"
```

`<key>` is its folder in `Games/`. To take a game off the site, delete its line in `src/games.json`.

Showcases: every upload of the channels in `CHANNELS` (`scripts/fetch-data.mjs`) shows up at the next build, which runs every hour once published.
`scripts/fetch-data.mjs` runs before every build: videos, executors, exchange rates, pictures. The executors page also asks WEAO live.

## Look

- A theme is five colours (`src/lib/themes.ts`, the hub's own themes); `src/styles.css` mixes the rest from them.
- Theme, language and currency: `src/lib/prefs.ts`. Translations: `src/lib/i18n.ts`, keyed by the English sentence.
- `src/components/HubWindow.tsx` and `src/hub.css`: the hub's menu, a port of `Library/src` with its sizes, colours and animation times. If the library changes its look, change it here too.
- `src/components/Dither.tsx`: the moving graphic behind the hero (WebGL). `Snow.tsx`: a few snowflakes. The lights on the top bar are in `Chrome.tsx`. `Cat.tsx`: the cat that walks as you scroll.
- `public/cat-santa.png` and `public/cat-plain.png`: eight 160 x 190 frames in a row (4 walk, sit, love, sleep, startled).
- Everything holds still for visitors who ask their system for reduced motion.
- Filled menu icons: Solar by 480 Design, CC BY 4.0. Outline icons: Lucide, ISC.
