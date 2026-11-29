import * as L from './logic.js';
import { sampleRecipes } from './seed.js';

const STORE_KEY = 'mealprep.v1';
const APP_VERSION = '1.0.0';

/* ---------------- Icons ---------------- */
const svg = (paths, size = 20) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
const P = {
  flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
  oven: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 8h18"/><rect x="7" y="11" width="10" height="6" rx="1"/>',
  leaf: '<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>',
  reroll: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
};
const I = {
  shuffle: svg('<path d="m18 14 4 4-4 4"/><path d="m18 2 4 4-4 4"/><path d="M2 18h1.973a4 4 0 0 0 3.3-1.7l5.454-7.6a4 4 0 0 1 3.3-1.7H22"/><path d="M2 6h1.972a4 4 0 0 1 3.6 2.2"/><path d="M22 18h-6.041a4 4 0 0 1-3.3-1.8l-.359-.45"/>', 18),
  lock: svg('<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>'),
  unlock: svg('<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/>'),
  reroll: svg(P.reroll),
  reroll18: svg(P.reroll, 18),
  chevDown: svg('<path d="m6 9 6 6 6-6"/>'),
  chevUp: svg('<path d="m18 15-6-6-6 6"/>'),
  back: svg('<path d="m15 18-6-6 6-6"/>', 22),
  plus: svg('<path d="M5 12h14"/><path d="M12 5v14"/>', 22),
  plus18: svg('<path d="M5 12h14"/><path d="M12 5v14"/>', 18),
  minus: svg('<path d="M5 12h14"/>', 18),
  search: svg('<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>', 18),
  cart: svg('<circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>'),
  share: svg('<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.59 13.51 6.83 3.98"/><path d="m15.41 6.51-6.82 3.98"/>', 22),
  sun: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>'),
  alert: svg('<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>', 18),
  x: svg('<path d="M18 6 6 18"/><path d="m6 6 12 12"/>', 16),
  shield: svg('<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>', 18),
  calendar: svg('<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/>'),
};
const METHOD_ICON = { stove: svg(P.flame, 12), oven: svg(P.oven, 12), nocook: svg(P.leaf, 12) };

/* ---------------- State ---------------- */
function freshState() {
  const st = L.normalizeState({ recipes: sampleRecipes() });
  st.plan = L.shuffleWeek(st.plan, st.recipes, st.settings);
  return st;
}
function load() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return L.normalizeState(JSON.parse(raw));
  } catch (e) { console.warn('Could not read saved data', e); }
  return freshState();
}
let state = load();
function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { toast('Could not save. Storage may be full or blocked.'); }
}
save();

const ui = { expanded: new Set(), filter: 'all', query: '', detailBase: false, wakeWanted: false, wakeLock: null, lastRoute: '' };

/* ---------------- Helpers ---------------- */
const app = document.getElementById('app');
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const round = (n) => Math.round(n || 0);
const fmtMacros = (m) => `${round(m.kcal).toLocaleString()} kcal · ${round(m.protein)}P · ${round(m.carbs)}C · ${round(m.fat)}F`;
const byId = () => L.indexById(state.recipes);
function linkify(text) {
  return esc(text).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>').replace(/\n/g, '<br>');
}
function fmtWeek(key) {
  if (!key) return 'this week';
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
function methodPill(method) {
  const cls = { stove: 'stove', oven: 'oven', nocook: 'nocook' }[method] || 'neutral';
  return `<span class="pill pill-${cls}">${METHOD_ICON[method] || ''}${esc(L.METHOD_LABEL[method] || method)}</span>`;
}
let toastTimer;
function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}

/* ---------------- Router ---------------- */
function route() {
  const h = location.hash.replace(/^#\/?/, '');
  const [name, id] = h.split('/');
  return { name: name || 'week', id: id ? decodeURIComponent(id) : undefined, raw: h };
}

function render() {
  const r = route();
  if (r.name === 'shuffle') { doShuffle(); location.replace('#/week'); return; }
  const same = r.raw === ui.lastRoute;
  const y = window.scrollY;
  if (!same) { releaseWake(); ui.wakeWanted = false; ui.detailBase = false; }
  const views = { week: viewWeek, recipes: viewRecipes, recipe: viewRecipe, edit: viewEdit, grocery: viewGrocery, settings: viewSettings };
  app.innerHTML = (views[r.name] || viewWeek)(r.id);
  const tab = { week: 'week', grocery: 'week', recipes: 'recipes', recipe: 'recipes', edit: 'recipes', settings: 'settings' }[r.name] || 'week';
  document.querySelectorAll('.tabbar a').forEach((a) => {
    if (a.dataset.tab === tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  window.scrollTo(0, same ? y : 0);
  ui.lastRoute = r.raw;
}
window.addEventListener('hashchange', render);

/* ---------------- Week ---------------- */
function viewWeek() {
  const ids = byId();
  const s = state.settings;
  const avg = L.weekAverage(state.plan, ids, s);
  const g = L.buildGrocery(state.plan, state.recipes, s, 'all');
  const count = g.items.length + state.grocery.extras.length;
  return `
  <header class="top">
    <div><p class="eyebrow">Week of ${esc(fmtWeek(state.plan.weekKey))}</p><h1>This Week</h1></div>
    <button class="btn btn-primary btn-pill" data-act="shuffle">${I.shuffle}Shuffle</button>
  </header>
  ${macroSummary(avg)}
  ${state.plan.sessions.map((sess, i) => sessionCard(sess, i, ids)).join('')}
  <a class="btn btn-outline btn-wide" href="#/grocery">${I.cart}Grocery list · ${count} item${count === 1 ? '' : 's'}</a>`;
}

function macroSummary(avg) {
  const s = state.settings;
  const cell = (label, val, unit, key) => {
    let target = '';
    if (s.targetsOn && +s.targets[key]) {
      const t = +s.targets[key];
      const ok = Math.abs(val - t) / t <= 0.1;
      target = `<span class="target ${ok ? 'ok' : 'off'}">${ok ? 'On target' : `of ${t.toLocaleString()}`}</span>`;
    }
    return `<div class="macro"><span class="label">${label}</span><span class="macro-val">${round(val).toLocaleString()}<small>${unit}</small></span>${target}</div>`;
  };
  return `<section class="card macro-grid" aria-label="Daily average">
    ${cell('Avg/day', avg.kcal, ' kcal', 'kcal')}${cell('Protein', avg.protein, ' g', 'protein')}${cell('Carbs', avg.carbs, ' g', 'carbs')}${cell('Fat', avg.fat, ' g', 'fat')}
  </section>`;
}

function sessionCard(sess, i, ids) {
  const conf = state.settings.sessions[i];
  const warn = L.methodWarning(sess, ids);
  const day = L.dayMacros(sess, ids, state.settings);
  const slots = L.SLOTS.filter((sl) => sl !== 'side' || sess.sideOn);
  return `<section class="card session" aria-label="Cook ${i + 1}">
    <div class="session-head">
      <div><h2>Cook ${i + 1}</h2><p class="muted small">Cook ${L.DAY_SHORT[conf.cookDay]} · eat ${L.eatRange(conf.cookDay, conf.days)} · ${conf.days} day${conf.days > 1 ? 's' : ''}</p></div>
      <label class="switch-label"><span>No-cook side</span><input type="checkbox" class="switch" data-change="side-on" data-s="${i}" ${sess.sideOn ? 'checked' : ''}></label>
    </div>
    ${warn ? `<p class="warn">${I.alert}<span>${esc(warn)}</span></p>` : ''}
    ${slots.map((slot) => dishRow(sess, i, slot, ids)).join('')}
    <div class="session-foot"><span class="muted">Per day</span><strong>${fmtMacros(day)}</strong></div>
  </section>`;
}

function dishRow(sess, i, slot, ids) {
  const cell = sess[slot];
  const r = ids[cell.id];
  const label = L.SLOT_LABEL[slot];
  if (!r) {
    const what = { lunch: 'lunch', dinner: 'dinner', shared: 'shared dish', side: 'no-cook side' }[slot];
    return `<div class="dish"><div class="dish-row"><div class="dish-main static">
      <span class="slot">${label}</span><span class="dish-empty">No ${what} recipes yet · <a href="#/edit/new">Add one</a></span>
    </div></div></div>`;
  }
  const key = `${i}-${slot}`;
  const open = ui.expanded.has(key);
  const meals = L.mealsFor(slot, i, state.settings);
  return `<div class="dish">
    <div class="dish-row">
      <button class="dish-main" data-act="expand" data-key="${key}" aria-expanded="${open}">
        <span class="slot-line"><span class="slot">${label}</span>${methodPill(r.method)}</span>
        <span class="dish-name">${esc(r.name)}</span>
      </button>
      <button class="icon-btn ${cell.locked ? 'is-locked' : ''}" data-act="lock" data-s="${i}" data-slot="${slot}" aria-pressed="${cell.locked}" aria-label="${cell.locked ? 'Unlock' : 'Lock'} ${esc(r.name)}">${cell.locked ? I.lock : I.unlock}</button>
      <button class="icon-btn" data-act="reroll" data-s="${i}" data-slot="${slot}" aria-label="Reroll ${esc(r.name)}" ${cell.locked ? 'disabled' : ''}>${I.reroll}</button>
      <button class="icon-btn ${open ? 'is-open' : ''}" data-act="expand" data-key="${key}" aria-expanded="${open}" aria-label="Details for ${esc(r.name)}">${open ? I.chevUp : I.chevDown}</button>
    </div>
    ${open ? expandPanel(r, meals) : ''}
  </div>`;
}

function expandPanel(r, meals) {
  const ings = L.scaleIngredients(r.ingredients, meals / (+r.servings || 1));
  return `<div class="panel">
    <div class="panel-head"><span class="label">Ingredients</span><span class="muted small">for ${meals} meals</span></div>
    ${ings.length ? `<ul class="ing-list">${ings.map((x) => `<li><span>${esc(x.name)}</span><strong>${esc(x.qty)}</strong></li>`).join('')}</ul>` : '<p class="muted small">No ingredients added yet.</p>'}
    <p class="muted small">Per serving: ${fmtMacros(r)}</p>
    ${r.notes ? `<div class="panel-notes"><span class="label">Notes</span><p>${linkify(r.notes)}</p></div>` : ''}
    <a class="link" href="#/recipe/${encodeURIComponent(r.id)}">Open full recipe</a>
  </div>`;
}

function doShuffle() {
  state.plan = L.shuffleWeek(state.plan, state.recipes, state.settings);
  ui.expanded.clear();
  save();
  toast('New picks for the week');
}

/* ---------------- Recipes ---------------- */
const FILTERS = [['all', 'All'], ['lunch', 'Lunch'], ['dinner', 'Dinner'], ['shared', 'Shared'], ['side', 'Side'], ['stove', 'Stove'], ['oven', 'Oven']];
const TYPE_ORDER = { lunch: 0, either: 1, dinner: 2, shared: 3, side: 4 };

function viewRecipes() {
  const n = state.recipes.length;
  return `
  <header class="top">
    <div><p class="eyebrow">${n} recipe${n === 1 ? '' : 's'}</p><h1>Recipes</h1></div>
    <a class="fab" href="#/edit/new" aria-label="Add recipe">${I.plus}</a>
  </header>
  <label class="search">${I.search}<span class="sr">Search recipes</span>
    <input type="search" id="q" value="${esc(ui.query)}" placeholder="Search recipes or ingredients" autocomplete="off">
  </label>
  <div class="chips" role="group" aria-label="Filter">
    ${FILTERS.map(([k, l]) => `<button class="chip ${ui.filter === k ? 'on' : ''}" data-act="filter" data-f="${k}" aria-pressed="${ui.filter === k}">${l}</button>`).join('')}
  </div>
  <div id="recipe-list">${recipeList()}</div>`;
}

function recipeList() {
  if (!state.recipes.length) {
    return `<div class="empty"><p>No recipes yet.</p><a class="btn btn-primary" href="#/edit/new">${I.plus18}Add your first recipe</a></div>`;
  }
  const q = ui.query.trim().toLowerCase();
  const f = ui.filter;
  const list = state.recipes.filter((r) => {
    if (f === 'lunch' && !(r.type === 'lunch' || r.type === 'either')) return false;
    if (f === 'dinner' && !(r.type === 'dinner' || r.type === 'either')) return false;
    if ((f === 'shared' || f === 'side') && r.type !== f) return false;
    if ((f === 'stove' || f === 'oven') && !L.fitsMethod(r, f)) return false;
    if (q && !(`${r.name}\n${r.ingredients}`.toLowerCase().includes(q))) return false;
    return true;
  }).sort((a, b) => (TYPE_ORDER[a.type] - TYPE_ORDER[b.type]) || a.name.localeCompare(b.name));
  if (!list.length) return '<div class="empty"><p>No recipes match.</p></div>';
  return `<ul class="card list">${list.map((r) => `<li><a class="row-link" href="#/recipe/${encodeURIComponent(r.id)}">
    <span class="row-main"><span class="row-title">${esc(r.name)}</span>
      <span class="slot-line"><span class="slot">${esc(L.TYPE_LABEL[r.type])}</span>${methodPill(r.method)}</span></span>
    <span class="row-side"><strong>${round(r.kcal)}</strong><span class="muted small">kcal · ${round(r.protein)}g P</span></span>
  </a></li>`).join('')}</ul>`;
}

function viewRecipe(id) {
  const ids = byId();
  const r = ids[id];
  if (!r) return notFound();
  const uses = L.findInPlan(state.plan, id);
  const use = uses[0];
  const meals = use ? L.mealsFor(use.slot, use.session, state.settings) : 0;
  const scaled = use && !ui.detailBase;
  const ings = L.scaleIngredients(r.ingredients, scaled ? meals / (+r.servings || 1) : 1);
  const goes = (r.goesWith || []).map((g) => ids[g]).filter(Boolean);
  return `
  <div class="topbar">
    <a class="back" href="#/recipes">${I.back}Recipes</a>
    <a class="text-btn" href="#/edit/${encodeURIComponent(r.id)}">Edit</a>
  </div>
  <h1 class="detail-title">${esc(r.name)}</h1>
  <div class="pill-row">
    <span class="pill pill-neutral lg">${esc(L.TYPE_LABEL[r.type])}</span>${methodPill(r.method).replace('class="pill ', 'class="pill lg ')}
    <span class="pill pill-neutral lg">Makes ${r.servings} serving${r.servings == 1 ? '' : 's'}</span>
  </div>
  ${uses.map((u) => `<p class="banner">${I.calendar}<span><strong>This week, Cook ${u.session + 1}:</strong> ${L.SLOT_LABEL[u.slot].toLowerCase()} for ${L.mealsFor(u.slot, u.session, state.settings)} meals</span></p>`).join('')}
  <section class="block"><h2 class="label">Per serving</h2>
    <div class="tiles">
      <div class="tile"><strong>${round(r.kcal)}</strong><span>kcal</span></div>
      <div class="tile"><strong>${round(r.protein)}g</strong><span>protein</span></div>
      <div class="tile"><strong>${round(r.carbs)}g</strong><span>carbs</span></div>
      <div class="tile"><strong>${round(r.fat)}g</strong><span>fat</span></div>
    </div>
  </section>
  <section class="block">
    <div class="block-head"><h2 class="label">Ingredients</h2>
      ${use ? `<button class="text-btn small" data-act="detail-toggle">${scaled ? `For ${meals} meals · show recipe` : `For ${r.servings} servings · show this week`}</button>` : `<span class="muted small">for ${r.servings} servings</span>`}
    </div>
    ${ings.length ? `<ul class="card ing-card">${ings.map((x) => `<li><span>${esc(x.name)}</span><span class="muted">${esc(x.qty)}</span></li>`).join('')}</ul>` : '<p class="muted">No ingredients added.</p>'}
  </section>
  ${r.notes ? `<section class="block"><h2 class="label">Notes</h2><p class="card notes">${linkify(r.notes)}</p></section>` : ''}
  ${goes.length ? `<section class="block"><h2 class="label">Goes well with</h2><div class="pill-row">${goes.map((g) => `<a class="chip" href="#/recipe/${encodeURIComponent(g.id)}">${esc(g.name)}</a>`).join('')}</div></section>` : ''}
  ${wakeButton('Keep screen on while cooking')}
  <button class="btn btn-danger-text btn-wide" data-act="delete-recipe" data-id="${esc(r.id)}">Delete recipe</button>`;
}

function notFound() {
  return `<div class="topbar"><a class="back" href="#/recipes">${I.back}Recipes</a></div><div class="empty"><p>That recipe doesn’t exist any more.</p></div>`;
}

/* ---------------- Recipe form ---------------- */
function viewEdit(id) {
  const isNew = !id || id === 'new';
  const r = isNew
    ? { id: '', name: '', type: 'lunch', method: 'stove', servings: 4, kcal: '', protein: '', carbs: '', fat: '', ingredients: '', notes: '', goesWith: [] }
    : byId()[id];
  if (!r) return notFound();
  const shared = state.recipes.filter((x) => x.type === 'shared');
  const radio = (name, value, label, checked) =>
    `<label><input type="radio" name="${name}" value="${value}" ${checked ? 'checked' : ''}><span>${label}</span></label>`;
  const num = (name, label, val) =>
    `<label class="field"><span class="field-label small muted">${label}</span><input type="number" name="${name}" inputmode="decimal" min="0" step="any" required value="${esc(val)}"></label>`;
  return `
  <div class="topbar">
    <a class="text-btn plain" href="${isNew ? '#/recipes' : `#/recipe/${encodeURIComponent(r.id)}`}">Cancel</a>
    <span class="topbar-title">${isNew ? 'New recipe' : 'Edit recipe'}</span>
    <span class="topbar-spacer"></span>
  </div>
  <form id="recipe-form" class="form" data-type="${r.type}" data-id="${esc(r.id)}" novalidate>
    <label class="field"><span class="field-label">Name</span><input type="text" name="name" required maxlength="80" value="${esc(r.name)}" placeholder="e.g. Chicken stir-fry"></label>
    <fieldset class="field"><legend class="field-label">Type</legend>
      <div class="chip-radios">
        ${Object.entries(L.TYPE_LABEL).map(([k, l]) => radio('type', k, l, r.type === k)).join('')}
      </div>
    </fieldset>
    <fieldset class="field method-field"><legend class="field-label">Cooking method</legend>
      <div class="seg seg-4">
        ${radio('method', 'stove', 'Stove', r.method === 'stove')}${radio('method', 'oven', 'Oven', r.method === 'oven')}${radio('method', 'both', 'Either', r.method === 'both')}${radio('method', 'other', 'Other', r.method === 'other' || r.method === 'nocook')}
      </div>
      <span class="hint muted small">“Either” recipes can fill the stove or the oven slot.</span>
    </fieldset>
    <div class="field row-between">
      <span class="field-label" id="servings-label">Servings it makes</span>
      <div class="stepper" role="group" aria-labelledby="servings-label">
        <button type="button" data-act="step" data-target="servings" data-d="-1" aria-label="Fewer servings">${I.minus}</button>
        <input type="number" name="servings" min="1" max="50" step="1" value="${esc(r.servings)}" aria-labelledby="servings-label">
        <button type="button" data-act="step" data-target="servings" data-d="1" aria-label="More servings">${I.plus18}</button>
      </div>
    </div>
    <fieldset class="field"><legend class="field-label">Macros per serving</legend>
      <div class="grid-2">${num('kcal', 'Calories (kcal)', r.kcal)}${num('protein', 'Protein (g)', r.protein)}${num('carbs', 'Carbs (g)', r.carbs)}${num('fat', 'Fat (g)', r.fat)}</div>
    </fieldset>
    <label class="field"><span class="field-label">Ingredients</span>
      <span class="hint muted small">One per line, amount first, for the whole recipe. E.g. “200 g brown rice”.</span>
      <textarea name="ingredients" rows="8" placeholder="200 g brown rice&#10;500 ml water">${esc(r.ingredients)}</textarea>
    </label>
    <label class="field"><span class="field-label">Notes or link <span class="muted normal">(optional)</span></span>
      <textarea name="notes" rows="3">${esc(r.notes)}</textarea>
    </label>
    <fieldset class="field goes-field"><legend class="field-label">Goes well with <span class="muted normal">(optional)</span></legend>
      ${shared.length ? `<div class="chip-checks">${shared.map((s) => `<label><input type="checkbox" name="goesWith" value="${esc(s.id)}" ${(r.goesWith || []).includes(s.id) ? 'checked' : ''}><span>${esc(s.name)}</span></label>`).join('')}</div>
      <span class="hint muted small">The shuffle prefers these shared dishes with this main.</span>` : '<span class="hint muted small">Add some shared dishes first.</span>'}
    </fieldset>
    <p class="form-error" id="form-error" role="alert"></p>
    <button type="submit" class="btn btn-primary btn-wide btn-lg">Save recipe</button>
  </form>`;
}

function saveRecipe(form) {
  const fd = new FormData(form);
  const err = form.querySelector('#form-error');
  const name = String(fd.get('name') || '').trim();
  const nums = {};
  for (const k of ['kcal', 'protein', 'carbs', 'fat']) {
    const v = String(fd.get(k) ?? '').trim();
    nums[k] = v === '' ? NaN : Number(v);
  }
  const servings = Math.round(Number(fd.get('servings')));
  if (!name) { err.textContent = 'Give the recipe a name.'; form.name.focus(); return; }
  if (!(servings >= 1)) { err.textContent = 'Servings must be at least 1.'; return; }
  const bad = Object.entries(nums).find(([, v]) => !(v >= 0));
  if (bad) { err.textContent = 'Fill in all four macros (use 0 if none).'; form[bad[0]].focus(); return; }
  const type = fd.get('type');
  const method = type === 'side' ? 'nocook' : fd.get('method');
  const existing = form.dataset.id ? byId()[form.dataset.id] : null;
  const rec = {
    id: existing ? existing.id : L.uid(),
    name, type, method, servings, ...nums,
    ingredients: String(fd.get('ingredients') || '').trim(),
    notes: String(fd.get('notes') || '').trim(),
    goesWith: type === 'shared' || type === 'side' ? [] : fd.getAll('goesWith'),
    sample: false,
  };
  if (existing) Object.assign(existing, rec); else state.recipes.push(rec);
  // A recipe whose type changed may no longer fit its slot in this week's plan.
  for (const sess of state.plan.sessions) {
    for (const slot of L.SLOTS) {
      if (sess[slot].id !== rec.id) continue;
      const fits = slot === 'lunch' ? ['lunch', 'either'].includes(type) : slot === 'dinner' ? ['dinner', 'either'].includes(type) : type === slot;
      if (!fits) sess[slot] = { id: null, locked: false };
    }
  }
  save();
  toast(existing ? 'Recipe saved' : 'Recipe added');
  location.hash = `#/recipe/${encodeURIComponent(rec.id)}`;
}

/* ---------------- Grocery ---------------- */
function viewGrocery() {
  const g = state.grocery;
  const view = g.view;
  const { items, hiddenStaples } = L.buildGrocery(state.plan, state.recipes, state.settings, view);
  const total = items.length + g.extras.length;
  const done = items.filter((x) => g.ticked[x.key]).length + g.extras.filter((x) => x.ticked).length;
  const groups = L.CATEGORIES.map((cat) => [cat, items.filter((x) => x.cat === cat)]).filter(([, xs]) => xs.length);
  const seg = (v, label) => `<button class="${String(view) === String(v) ? 'on' : ''}" data-act="g-view" data-v="${v}" aria-pressed="${String(view) === String(v)}">${label}</button>`;
  const row = (x) => {
    const on = !!g.ticked[x.key];
    return `<label class="check-row ${on ? 'done' : ''}"><input type="checkbox" data-change="g-tick" data-key="${esc(x.key)}" ${on ? 'checked' : ''}>
      <span class="check-main"><span>${esc(x.name)}</span>${x.sources.length > 1 ? `<span class="muted small">${esc(x.sources.join(' · '))}</span>` : ''}</span>
      <strong>${esc(x.qty)}</strong></label>`;
  };
  return `
  <div class="topbar">
    <a class="back" href="#/week">${I.back}This Week</a>
    <button class="icon-btn" data-act="g-share" aria-label="Share list">${I.share}</button>
  </div>
  <h1 class="detail-title">Grocery list</h1>
  <div class="seg seg-3 seg-buttons" role="group" aria-label="Show list for">${seg(0, 'Cook 1')}${seg(1, 'Cook 2')}${seg('all', 'Whole week')}</div>
  <div class="progress-wrap">
    <div class="row-between small"><strong>${done} of ${total} in the basket</strong>
      ${hiddenStaples.length ? `<a href="#/settings" class="muted">${hiddenStaples.length} staple${hiddenStaples.length > 1 ? 's' : ''} hidden</a>` : ''}</div>
    <div class="progress"><div style="width:${total ? Math.round((done / total) * 100) : 0}%"></div></div>
  </div>
  ${!items.length && !g.extras.length ? '<div class="empty"><p>Nothing to buy yet. Shuffle a week first.</p></div>' : ''}
  ${groups.map(([cat, xs]) => `<section class="card group" aria-label="${esc(cat)}"><h2 class="label">${esc(cat)}</h2>
    ${[...xs.filter((x) => !g.ticked[x.key]), ...xs.filter((x) => g.ticked[x.key])].map(row).join('')}</section>`).join('')}
  <section class="card group" aria-label="Added by you"><h2 class="label">Added by you</h2>
    ${[...g.extras.filter((x) => !x.ticked), ...g.extras.filter((x) => x.ticked)].map((x) => `<div class="check-row ${x.ticked ? 'done' : ''}">
      <label class="check-label"><input type="checkbox" data-change="g-tick-extra" data-id="${esc(x.id)}" ${x.ticked ? 'checked' : ''}><span class="check-main"><span>${esc(x.name)}</span></span></label>
      <button class="icon-btn sm" data-act="g-del-extra" data-id="${esc(x.id)}" aria-label="Remove ${esc(x.name)}">${I.x}</button></div>`).join('')}
    <form class="add-row" id="extra-form"><label class="grow"><span class="sr">Add an item</span><input type="text" name="item" placeholder="Add an item…" maxlength="60" autocomplete="off"></label>
      <button type="submit" class="icon-btn accent" aria-label="Add item">${I.plus18}</button></form>
  </section>
  ${wakeButton('Keep screen on while shopping')}
  ${done ? `<button class="btn btn-ghost btn-wide" data-act="g-clear">${I.reroll18}Untick everything</button>` : ''}`;
}

function groceryText() {
  const g = state.grocery;
  const { items } = L.buildGrocery(state.plan, state.recipes, state.settings, g.view);
  const title = g.view === 'all' ? 'Whole week' : `Cook ${g.view + 1}`;
  const lines = [`Grocery list (${title})`];
  for (const cat of L.CATEGORIES) {
    const xs = items.filter((x) => x.cat === cat && !g.ticked[x.key]);
    if (!xs.length) continue;
    lines.push('', cat);
    for (const x of xs) lines.push(`- ${x.name}${x.qty ? ` — ${x.qty}` : ''}`);
  }
  const ex = g.extras.filter((x) => !x.ticked);
  if (ex.length) { lines.push('', 'Extras'); for (const x of ex) lines.push(`- ${x.name}`); }
  return lines.join('\n');
}

async function shareList() {
  const text = groceryText();
  try {
    if (navigator.share) { await navigator.share({ title: 'Grocery list', text }); return; }
  } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(text); toast('List copied'); } catch { toast('Could not share the list'); }
}

/* ---------------- Settings ---------------- */
function viewSettings() {
  const s = state.settings;
  const samples = state.recipes.filter((r) => r.sample).length;
  const sessionRow = (c, i) => `<div class="set-row">
      <div class="grow"><label class="field-label" for="cook-day-${i}">Cook ${i + 1}</label>
        <select id="cook-day-${i}" data-change="set-cookday" data-s="${i}">${L.DAY_LONG.map((d, k) => `<option value="${k}" ${k === c.cookDay ? 'selected' : ''}>${d}</option>`).join('')}</select></div>
      <div><span class="small muted block" id="days-label-${i}">Days it covers</span>
        <div class="stepper" role="group" aria-labelledby="days-label-${i}">
          <button type="button" data-act="day-step" data-s="${i}" data-d="-1" aria-label="Fewer days" ${c.days <= 1 ? 'disabled' : ''}>${I.minus}</button>
          <output>${c.days}</output>
          <button type="button" data-act="day-step" data-s="${i}" data-d="1" aria-label="More days" ${c.days >= 7 ? 'disabled' : ''}>${I.plus18}</button>
        </div></div>
    </div>`;
  const target = (k, label) => `<label class="field"><span class="field-label small muted">${label}</span><input type="number" min="0" inputmode="numeric" data-change="set-target" data-k="${k}" value="${esc(s.targets[k])}" ${s.targetsOn ? '' : 'disabled'}></label>`;
  return `
  <header class="top"><div><h1>Settings</h1></div></header>
  <section class="block"><h2 class="label">Cook sessions</h2>
    <div class="card pad">${s.sessions.map(sessionRow).join('<hr>')}</div>
    <p class="hint muted small">Together they cover ${s.sessions[0].days + s.sessions[1].days} days.</p>
  </section>
  <section class="block"><h2 class="label">No-cook side is eaten with</h2>
    <div class="seg seg-3">
      ${['lunch', 'dinner', 'both'].map((v) => `<label><input type="radio" name="sideWith" value="${v}" data-change="set-sidewith" ${s.sideWith === v ? 'checked' : ''}><span>${v[0].toUpperCase() + v.slice(1)}</span></label>`).join('')}
    </div>
    <p class="hint muted small">${s.sideWith === 'both' ? '2 servings a day.' : '1 serving a day.'}</p>
  </section>
  <section class="block">
    <div class="block-head"><h2 class="label">Daily macro targets</h2>
      <label class="switch-label"><span class="sr">Use daily targets</span><input type="checkbox" class="switch" data-change="set-targets-on" ${s.targetsOn ? 'checked' : ''}></label></div>
    <div class="grid-2">${target('kcal', 'Calories (kcal)')}${target('protein', 'Protein (g)')}${target('carbs', 'Carbs (g)')}${target('fat', 'Fat (g)')}</div>
  </section>
  <section class="block"><h2 class="label">Staples (hidden from the grocery list)</h2>
    <div class="pill-row">
      ${s.staples.map((x, k) => `<button class="chip removable" data-act="staple-del" data-k="${k}" aria-label="Remove ${esc(x)}">${esc(x)}${I.x}</button>`).join('')}
    </div>
    <form class="add-row card" id="staple-form"><label class="grow"><span class="sr">Add a staple</span><input type="text" name="staple" placeholder="Add a staple, e.g. garlic" maxlength="40" autocomplete="off"></label>
      <button type="submit" class="icon-btn accent" aria-label="Add staple">${I.plus18}</button></form>
  </section>
  <section class="block"><h2 class="label">Your data</h2>
    <div class="card pad stack">
      <p class="row-start small">${I.shield}<span id="storage-status">Saved only on this phone${s.lastBackup ? ` · last backup ${esc(new Date(s.lastBackup).toLocaleDateString())}` : ' · no backup yet'}</span></p>
      <div class="grid-2"><button class="btn btn-primary" data-act="export">Export backup</button><button class="btn btn-outline" data-act="import">Import</button></div>
      <input type="file" id="import-file" accept="application/json,.json" hidden data-change="import-file">
      ${samples ? `<button class="btn btn-ghost" data-act="remove-samples">Remove ${samples} sample recipe${samples > 1 ? 's' : ''}</button>` : ''}
      <button class="btn btn-danger-text" data-act="reset">Erase everything</button>
    </div>
  </section>
  <p class="muted small center">Meal Prep Picker ${APP_VERSION}</p>`;
}

function exportData() {
  state.settings.lastBackup = new Date().toISOString();
  save();
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `meal-prep-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  render();
  toast('Backup saved to your downloads');
}

async function importData(file) {
  try {
    const data = JSON.parse(await file.text());
    if (!data || !Array.isArray(data.recipes)) throw new Error('not a backup');
    if (!confirm(`Replace everything with this backup (${data.recipes.length} recipes)?`)) return;
    state = L.normalizeState(data);
    save();
    render();
    toast('Backup imported');
  } catch {
    toast('That file isn’t a Meal Prep backup');
  }
}

/* ---------------- Screen wake lock ---------------- */
function wakeButton(label) {
  if (!('wakeLock' in navigator)) return '';
  return `<button class="btn btn-outline btn-wide ${ui.wakeWanted ? 'on' : ''}" data-act="wake" aria-pressed="${ui.wakeWanted}">${I.sun}${ui.wakeWanted ? 'Screen will stay on' : label}</button>`;
}
async function requestWake() {
  try { ui.wakeLock = await navigator.wakeLock.request('screen'); } catch { ui.wakeWanted = false; toast('Couldn’t keep the screen on'); render(); }
}
function releaseWake() {
  if (ui.wakeLock) { ui.wakeLock.release().catch(() => {}); ui.wakeLock = null; }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && ui.wakeWanted) requestWake();
});

/* ---------------- Events ---------------- */
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const a = el.dataset.act;
  const s = el.dataset.s != null ? Number(el.dataset.s) : null;
  const slot = el.dataset.slot;
  switch (a) {
    case 'shuffle': doShuffle(); render(); break;
    case 'reroll':
      state.plan = L.rerollSlot(state.plan, s, slot, state.recipes, state.settings);
      save(); render(); break;
    case 'lock': {
      const c = state.plan.sessions[s][slot];
      c.locked = !c.locked;
      save(); render(); break;
    }
    case 'expand': {
      const k = el.dataset.key;
      if (ui.expanded.has(k)) ui.expanded.delete(k); else ui.expanded.add(k);
      render(); break;
    }
    case 'filter': ui.filter = el.dataset.f; render(); break;
    case 'step': {
      const input = el.closest('form')[el.dataset.target];
      input.value = Math.min(50, Math.max(1, (Math.round(+input.value) || 1) + Number(el.dataset.d)));
      break;
    }
    case 'detail-toggle': ui.detailBase = !ui.detailBase; render(); break;
    case 'delete-recipe': {
      const r = byId()[el.dataset.id];
      if (!r || !confirm(`Delete “${r.name}”?`)) return;
      L.removeRecipes(state, [r.id]);
      save(); toast('Recipe deleted'); location.hash = '#/recipes'; break;
    }
    case 'wake':
      ui.wakeWanted = !ui.wakeWanted;
      if (ui.wakeWanted) requestWake(); else releaseWake();
      render(); break;
    case 'g-view': state.grocery.view = el.dataset.v === 'all' ? 'all' : Number(el.dataset.v); save(); render(); break;
    case 'g-share': shareList(); break;
    case 'g-clear':
      state.grocery.ticked = {};
      state.grocery.extras.forEach((x) => { x.ticked = false; });
      save(); render(); break;
    case 'g-del-extra':
      state.grocery.extras = state.grocery.extras.filter((x) => x.id !== el.dataset.id);
      save(); render(); break;
    case 'day-step': {
      const c = state.settings.sessions[s];
      c.days = Math.min(7, Math.max(1, c.days + Number(el.dataset.d)));
      save(); render(); break;
    }
    case 'staple-del':
      state.settings.staples.splice(Number(el.dataset.k), 1);
      save(); render(); break;
    case 'export': exportData(); break;
    case 'import': document.getElementById('import-file').click(); break;
    case 'remove-samples': {
      const ids = state.recipes.filter((r) => r.sample).map((r) => r.id);
      if (!confirm(`Remove ${ids.length} sample recipes? Your own recipes stay.`)) return;
      L.removeRecipes(state, ids);
      save(); render(); toast('Sample recipes removed'); break;
    }
    case 'reset':
      if (!confirm('Erase all recipes, settings and plans on this phone? This can’t be undone.')) return;
      state = L.normalizeState({});
      save(); render(); toast('Everything erased'); break;
    default: break;
  }
});

document.addEventListener('change', (e) => {
  const el = e.target;
  if (el.form && el.form.id === 'recipe-form' && el.name === 'type') { el.form.dataset.type = el.value; return; }
  const c = el.dataset.change;
  if (!c) return;
  const s = el.dataset.s != null ? Number(el.dataset.s) : null;
  switch (c) {
    case 'side-on': state.plan.sessions[s].sideOn = el.checked; break;
    case 'g-tick': if (el.checked) state.grocery.ticked[el.dataset.key] = true; else delete state.grocery.ticked[el.dataset.key]; break;
    case 'g-tick-extra': { const x = state.grocery.extras.find((y) => y.id === el.dataset.id); if (x) x.ticked = el.checked; break; }
    case 'set-cookday': state.settings.sessions[s].cookDay = Number(el.value); break;
    case 'set-sidewith': state.settings.sideWith = el.value; break;
    case 'set-targets-on': state.settings.targetsOn = el.checked; break;
    case 'set-target': state.settings.targets[el.dataset.k] = Math.max(0, Number(el.value) || 0); break;
    case 'import-file': if (el.files[0]) importData(el.files[0]); el.value = ''; return;
    default: return;
  }
  save();
  render();
});

document.addEventListener('input', (e) => {
  if (e.target.form?.id === 'recipe-form') document.getElementById('form-error').textContent = '';
  if (e.target.id === 'q') {
    ui.query = e.target.value;
    document.getElementById('recipe-list').innerHTML = recipeList();
  }
});

document.addEventListener('submit', (e) => {
  const f = e.target;
  e.preventDefault();
  if (f.id === 'recipe-form') saveRecipe(f);
  if (f.id === 'extra-form') {
    const name = f.item.value.trim();
    if (!name) return;
    state.grocery.extras.push({ id: L.uid(), name, ticked: false });
    save(); render();
    document.querySelector('#extra-form input')?.focus();
  }
  if (f.id === 'staple-form') {
    const name = f.staple.value.trim().toLowerCase();
    if (!name) return;
    if (!state.settings.staples.includes(name)) state.settings.staples.push(name);
    save(); render();
  }
});

/* ---------------- Boot ---------------- */
render();
if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('./sw.js').catch((e) => console.warn('Service worker not registered', e));
}
