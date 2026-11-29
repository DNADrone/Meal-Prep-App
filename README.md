# Meal Prep Picker

An app to randomize and track my meal preps and my recipes, including their grocery lists, every week. Vibe coded with Claude.

A small offline app (PWA) that picks two meal-prep sessions a week, shows macros and builds the grocery list.
Everything is stored on the phone; there is no server or account.

## What's in version 1

- **This Week**: 2 cook sessions, each with a lunch, a dinner, a shared dish and an optional no-cook side.
  - One main is always stove and the other is oven.
  - No recipe is used twice in a week, and last week's recipes are avoided when there are enough recipes.
  - Each dish can be locked 🔒, rerolled 🔄 and expanded to show its scaled ingredients and notes.
  - Shows per-day macros for each session and a weekly average, with optional daily targets.
- **Recipes**: search, filters, add/edit/delete, and a detail view with amounts scaled to this week.
- **Grocery list**: amounts scaled and combined across recipes, grouped by aisle.
  - Switch between Cook 1, Cook 2 or the whole week.
  - Tick items off, add your own items and share the list.
  - Staples you always have (salt, oil…) are hidden.
- **Settings**: cook days and days covered, what the side is eaten with, macro targets, staples, export/import backup, and remove the sample recipes.
- **Phone features**: works offline, installs to the home screen, long-press shortcuts (Shuffle, Grocery list) and a "keep screen on" button while cooking or shopping.

## Writing ingredients

Use one line per ingredient with the amount first, for the whole recipe:

```
200 g brown rice
2 heads broccoli
½ bunch fresh dill
1 can coconut milk
salt
```

Ingredients with the same name and unit are added together on the grocery list (`g`/`kg` and `ml`/`l` are converted).
Countable items are rounded up for shopping.

## Run it locally

```
npm run serve        # http://localhost:8080
npm test             # logic tests (Node 18+)
```

## Install on Android

The app has to be served over **https** for Chrome to install it, for example with GitHub Pages, Netlify or Cloudflare Pages (all free).
Open the link in Chrome and tap **Install app** (or ⋮ → *Add to Home screen*).

After installing, use **Settings → Export backup** now and then. Clearing Chrome's site data erases the recipes.

## Files

| File | What it does |
|---|---|
| `index.html`, `styles.css` | Page shell and styling |
| `app.js` | Screens and interactions |
| `logic.js` | Shuffle rules, macros, ingredient scaling, grocery list (no DOM; tested) |
| `seed.js` | Sample recipes |
| `sw.js`, `manifest.webmanifest`, `icons/` | Offline support and install |

When you change any file, bump `VERSION` in `sw.js` so installed copies update.
