// Pure app logic (no DOM). Imported by app.js and by the Node tests.

export const SLOTS = ['lunch', 'dinner', 'shared', 'side'];
export const SLOT_LABEL = { lunch: 'Lunch', dinner: 'Dinner', shared: 'Shared', side: 'Side' };
export const TYPE_LABEL = {
  lunch: 'Lunch', dinner: 'Dinner', either: 'Lunch or dinner', shared: 'Shared', side: 'No-cook side',
};
export const METHOD_LABEL = {
  stove: 'Stove', oven: 'Oven', both: 'Stove or oven', other: 'Other', nocook: 'No-cook',
};
export const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const DAY_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const CATEGORIES = ['Produce', 'Meat, fish & tofu', 'Dairy & eggs', 'Pantry', 'Other'];

export const DEFAULT_SETTINGS = {
  sessions: [{ cookDay: 0, days: 4 }, { cookDay: 4, days: 3 }],
  sideWith: 'lunch', // 'lunch' | 'dinner' | 'both'
  targetsOn: false,
  targets: { kcal: 1800, protein: 120, carbs: 180, fat: 60 },
  staples: ['salt', 'black pepper', 'olive oil', 'water'],
  lastBackup: null,
};

const clone = (x) => JSON.parse(JSON.stringify(x));

export function uid() {
  return Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
}

export function indexById(recipes) {
  const m = {};
  for (const r of recipes) m[r.id] = r;
  return m;
}

/* ---------------- Plan structure ---------------- */

const emptyCell = () => ({ id: null, locked: false });
export const emptySession = () => ({
  lunch: emptyCell(), dinner: emptyCell(), shared: emptyCell(), side: emptyCell(), sideOn: true,
});
export const emptyPlan = () => ({ weekKey: null, prevIds: [], sessions: [emptySession(), emptySession()] });

/** Monday (yyyy-mm-dd) of the week being planned. Planning on Sunday counts as next week. */
export function weekKey(date = new Date()) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function eatRange(cookDay, days) {
  const start = (cookDay + 1) % 7;
  const end = (cookDay + days) % 7;
  return days <= 1 ? DAY_SHORT[start] : `${DAY_SHORT[start]}–${DAY_SHORT[end]}`;
}

export function servingsPerDay(slot, settings) {
  if (slot === 'shared') return 2; // eaten with lunch and dinner
  if (slot === 'side') return settings.sideWith === 'both' ? 2 : 1;
  return 1;
}

export function mealsFor(slot, sessionIndex, settings) {
  return settings.sessions[sessionIndex].days * servingsPerDay(slot, settings);
}

function visibleSlots(sess) {
  return SLOTS.filter((s) => s !== 'side' || sess.sideOn);
}

export function planIds(plan) {
  const ids = [];
  for (const sess of plan.sessions) for (const s of visibleSlots(sess)) if (sess[s].id) ids.push(sess[s].id);
  return ids;
}

export function findInPlan(plan, id) {
  const out = [];
  plan.sessions.forEach((sess, i) => visibleSlots(sess).forEach((slot) => {
    if (sess[slot].id === id) out.push({ session: i, slot });
  }));
  return out;
}

/* ---------------- Macros ---------------- */

const ZERO = () => ({ kcal: 0, protein: 0, carbs: 0, fat: 0 });

export function dayMacros(sess, byId, settings) {
  const t = ZERO();
  for (const slot of visibleSlots(sess)) {
    const r = byId[sess[slot].id];
    if (!r) continue;
    const k = servingsPerDay(slot, settings);
    t.kcal += (+r.kcal || 0) * k;
    t.protein += (+r.protein || 0) * k;
    t.carbs += (+r.carbs || 0) * k;
    t.fat += (+r.fat || 0) * k;
  }
  return t;
}

export function weekAverage(plan, byId, settings) {
  const t = ZERO();
  let days = 0;
  plan.sessions.forEach((sess, i) => {
    const d = settings.sessions[i].days;
    const m = dayMacros(sess, byId, settings);
    for (const k of Object.keys(t)) t[k] += m[k] * d;
    days += d;
  });
  if (days) for (const k of Object.keys(t)) t[k] /= days;
  return t;
}

/* ---------------- Shuffle ---------------- */

function eligible(r, slot) {
  if (slot === 'lunch') return r.type === 'lunch' || r.type === 'either';
  if (slot === 'dinner') return r.type === 'dinner' || r.type === 'either';
  return r.type === slot;
}

export const fitsMethod = (r, m) => !!r && (r.method === m || r.method === 'both');

function opposite(r) {
  if (!r) return 'any';
  if (r.method === 'stove') return 'oven';
  if (r.method === 'oven') return 'stove';
  return 'any';
}

const fitsTarget = (r, t) => (t === 'any' ? fitsMethod(r, 'stove') || fitsMethod(r, 'oven') : fitsMethod(r, t));

function choose(pool, tiers, rng) {
  for (const t of tiers) {
    const c = pool.filter(t);
    if (c.length) return c[Math.floor(rng() * c.length)];
  }
  return null;
}

/** Picks a lunch/dinner. Order of importance: stove/oven rule, then no repeat this week, then not last week. */
function pickMain(recipes, slot, target, ctx) {
  const pool = recipes.filter((r) => eligible(r, slot) && r.id !== ctx.sibling);
  const nc = (r) => r.id !== ctx.current;
  const w = (r) => !ctx.week.has(r.id);
  const p = (r) => !ctx.prev.has(r.id);
  const m = (r) => fitsTarget(r, target);
  return choose(pool, [
    (r) => m(r) && w(r) && p(r) && nc(r),
    (r) => m(r) && w(r) && nc(r),
    (r) => m(r) && nc(r),
    (r) => w(r) && p(r) && nc(r),
    (r) => w(r) && nc(r),
    nc,
    () => true,
  ], ctx.rng);
}

function pickOther(recipes, slot, ctx, paired) {
  const pool = recipes.filter((r) => eligible(r, slot));
  const nc = (r) => r.id !== ctx.current;
  const w = (r) => !ctx.week.has(r.id);
  const p = (r) => !ctx.prev.has(r.id);
  const pr = (r) => paired.has(r.id);
  return choose(pool, [
    (r) => pr(r) && w(r) && p(r) && nc(r),
    (r) => w(r) && p(r) && nc(r),
    (r) => w(r) && nc(r),
    nc,
    () => true,
  ], ctx.rng);
}

function pairedWith(sess, byId) {
  const set = new Set();
  for (const s of ['lunch', 'dinner']) for (const id of byId[sess[s].id]?.goesWith || []) set.add(id);
  return set;
}

function idsOfSession(sess, onlyLocked = false) {
  return SLOTS.map((s) => sess[s]).filter((c) => c.id && (!onlyLocked || c.locked)).map((c) => c.id);
}

function fillSession(sess, recipes, byId, base) {
  const L = sess.lunch;
  const D = sess.dinner;
  let tL;
  let tD;
  if (L.locked && !D.locked) tD = opposite(byId[L.id]);
  else if (D.locked && !L.locked) tL = opposite(byId[D.id]);
  else {
    const ovenLunch = base.rng() < 0.5;
    tL = ovenLunch ? 'oven' : 'stove';
    tD = ovenLunch ? 'stove' : 'oven';
  }
  if (!L.locked) L.id = pickMain(recipes, 'lunch', tL, { ...base, sibling: D.locked ? D.id : null, current: null })?.id ?? null;
  if (!D.locked) D.id = pickMain(recipes, 'dinner', tD, { ...base, sibling: L.id, current: null })?.id ?? null;
  if (!sess.shared.locked) sess.shared.id = pickOther(recipes, 'shared', { ...base, current: null }, pairedWith(sess, byId))?.id ?? null;
  if (!sess.side.locked) sess.side.id = pickOther(recipes, 'side', { ...base, current: null }, new Set())?.id ?? null;
}

export function shuffleWeek(plan, recipes, settings, rng = Math.random, today = new Date()) {
  const byId = indexById(recipes);
  const key = weekKey(today);
  const prevIds = plan.weekKey && plan.weekKey !== key ? planIds(plan) : (plan.prevIds || []);
  const next = clone(plan);
  next.weekKey = key;
  next.prevIds = prevIds;
  const prev = new Set(prevIds);
  next.sessions.forEach((sess, i) => {
    const week = new Set();
    next.sessions.forEach((o, j) => {
      if (j === i) return;
      // earlier sessions are already re-picked; later ones only keep their locked dishes
      for (const id of idsOfSession(o, j > i)) week.add(id);
    });
    fillSession(sess, recipes, byId, { week, prev, rng });
  });
  return next;
}

export function rerollSlot(plan, sIdx, slot, recipes, settings, rng = Math.random) {
  const byId = indexById(recipes);
  const next = clone(plan);
  const sess = next.sessions[sIdx];
  const week = new Set();
  next.sessions.forEach((o, j) => { if (j !== sIdx) for (const id of idsOfSession(o)) week.add(id); });
  const ctx = { week, prev: new Set(next.prevIds || []), rng, current: sess[slot].id };
  let r;
  if (slot === 'lunch' || slot === 'dinner') {
    const sib = slot === 'lunch' ? 'dinner' : 'lunch';
    r = pickMain(recipes, slot, opposite(byId[sess[sib].id]), { ...ctx, sibling: sess[sib].id });
  } else {
    r = pickOther(recipes, slot, ctx, slot === 'shared' ? pairedWith(sess, byId) : new Set());
  }
  sess[slot].id = r?.id ?? null;
  return next;
}

export function methodWarning(sess, byId) {
  const l = byId[sess.lunch.id];
  const d = byId[sess.dinner.id];
  if (!l || !d) return null;
  const ok = (fitsMethod(l, 'stove') && fitsMethod(d, 'oven')) || (fitsMethod(l, 'oven') && fitsMethod(d, 'stove'));
  if (ok) return null;
  if (!fitsMethod(l, 'oven') && !fitsMethod(d, 'oven')) return 'Both mains use the stove. Add more oven recipes to fix this.';
  if (!fitsMethod(l, 'stove') && !fitsMethod(d, 'stove')) return 'Both mains use the oven. Add more stove recipes to fix this.';
  return 'The mains don’t split between stove and oven.';
}

/* ---------------- Ingredients ---------------- */

const FRAC = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3, '⅛': 0.125 };
const UNITS = {
  g: 'g', gm: 'g', gms: 'g', gr: 'g', gram: 'g', grams: 'g', kg: 'kg', kgs: 'kg', kilo: 'kg', kilos: 'kg',
  ml: 'ml', l: 'l', litre: 'l', litres: 'l', liter: 'l', liters: 'l',
  tbsp: 'tbsp', tbs: 'tbsp', tablespoon: 'tbsp', tablespoons: 'tbsp', tsp: 'tsp', teaspoon: 'tsp', teaspoons: 'tsp',
  cup: 'cup', cups: 'cup', can: 'can', cans: 'can', tin: 'can', tins: 'can', jar: 'jar', jars: 'jar',
  bunch: 'bunch', bunches: 'bunch', head: 'head', heads: 'head', clove: 'clove', cloves: 'clove',
  piece: 'piece', pieces: 'piece', pinch: 'pinch', handful: 'handful', handfuls: 'handful',
  oz: 'oz', lb: 'lb', lbs: 'lb', pack: 'pack', packs: 'pack', slice: 'slice', slices: 'slice',
};
const PLURAL_UNITS = { cup: 'cups', can: 'cans', jar: 'jars', bunch: 'bunches', head: 'heads', clove: 'cloves', piece: 'pieces', handful: 'handfuls', pack: 'packs', slice: 'slices' };

function singular(word) {
  if (word.length <= 3 || word.endsWith('ss')) return word;
  if (word.endsWith('ies')) return word.slice(0, -3) + 'y';
  if (word.endsWith('oes') || word.endsWith('ches') || word.endsWith('shes')) return word.slice(0, -2);
  if (word.endsWith('s')) return word.slice(0, -1);
  return word;
}

/** Name without notes ("garlic, minced" → "garlic") or brackets. */
function shortName(name) {
  return name.replace(/\([^)]*\)/g, '').split(',')[0].replace(/\s+/g, ' ').trim();
}

export function normName(name) {
  const words = shortName(name).toLowerCase().replace(/[^\p{L}\p{N}\s&-]/gu, '').split(' ').filter(Boolean);
  if (words.length) words[words.length - 1] = singular(words[words.length - 1]);
  return words.join(' ');
}

const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);

export function parseIngredient(line) {
  let s = String(line).trim().replace(/^[-•*]\s*/, '');
  if (!s) return null;
  let qty = null;
  let m;
  if ((m = s.match(/^(\d+)\s+(\d+)\/(\d+)/))) qty = +m[1] + m[2] / m[3];
  else if ((m = s.match(/^(\d+)\/(\d+)/))) qty = m[1] / m[2];
  else if ((m = s.match(/^(\d+(?:[.,]\d+)?)\s*([½¼¾⅓⅔⅛])?/))) qty = parseFloat(m[1].replace(',', '.')) + (m[2] ? FRAC[m[2]] : 0);
  else if ((m = s.match(/^([½¼¾⅓⅔⅛])/))) qty = FRAC[m[1]];
  let unit = '';
  if (m) {
    s = s.slice(m[0].length).trim();
    const um = s.match(/^([a-zA-Z]+)\.?(?=\s|$)/);
    if (um && UNITS[um[1].toLowerCase()]) {
      unit = UNITS[um[1].toLowerCase()];
      s = s.slice(um[0].length).trim();
    }
    s = s.replace(/^of\s+/i, '');
  }
  if (unit === 'kg') { qty *= 1000; unit = 'g'; }
  if (unit === 'l') { qty *= 1000; unit = 'ml'; }
  const name = s || String(line).trim();
  return { qty, unit, name: cap(name), short: cap(shortName(name)), key: normName(name) };
}

const trimNum = (n, d = 2) => String(parseFloat(n.toFixed(d)));

function fraction(q) {
  const whole = Math.floor(q + 1e-9);
  const r = q - whole;
  const opts = [[0, ''], [0.25, '¼'], [1 / 3, '⅓'], [0.5, '½'], [2 / 3, '⅔'], [0.75, '¾'], [1, '']];
  let best = opts[0];
  for (const o of opts) if (Math.abs(r - o[0]) < Math.abs(r - best[0])) best = o;
  const w = whole + (best[0] === 1 ? 1 : 0);
  if (!w && !best[1]) return trimNum(q);
  return (w ? String(w) : '') + best[1];
}

export function formatQty(q, unit) {
  if (q == null || Number.isNaN(q)) return '';
  if ((unit === 'g' || unit === 'ml') && q >= 1000) return `${trimNum(q / 1000)} ${unit === 'g' ? 'kg' : 'l'}`;
  if (unit === 'g' || unit === 'ml') return `${q >= 100 ? Math.round(q / 5) * 5 : Math.round(q)} ${unit}`;
  const n = fraction(q);
  if (!unit) return n;
  const plural = q > 1 + 1e-9 && PLURAL_UNITS[unit] ? PLURAL_UNITS[unit] : unit;
  return `${n} ${plural}`;
}

export const ingredientLines = (text) => String(text || '').split('\n').map((l) => l.trim()).filter(Boolean);

/** Ingredients scaled by factor (needed servings / recipe servings). */
export function scaleIngredients(text, factor) {
  const changed = Math.abs(factor - 1) > 1e-9;
  return ingredientLines(text).map(parseIngredient).filter(Boolean).map((p) => ({
    name: changed ? p.short : p.name,
    qty: p.qty == null ? '' : formatQty(p.qty * factor, p.unit),
  }));
}

/* ---------------- Grocery ---------------- */

const kw = (list) => list.map((w) => new RegExp(`(^|\\s)${w}($|\\s)`));
const PANTRY_FIRST = kw(['stock', 'broth', 'sauce', 'powder', 'dried', 'seasoning', 'paste', 'oil', 'vinegar', 'coconut milk', 'peanut butter', 'black pepper', 'flake', 'noodle', 'cube', 'canned', 'tinned', 'breadcrumb']);
const MEAT = kw(['chicken', 'beef', 'pork', 'turkey', 'lamb', 'mince', 'salmon', 'tuna', 'cod', 'fish', 'prawn', 'shrimp', 'bacon', 'sausage', 'ham', 'steak', 'tofu', 'tempeh', 'strip', 'thigh', 'breast', 'fillet']);
const DAIRY = kw(['milk', 'yogurt', 'yoghurt', 'cheese', 'feta', 'parmesan', 'mozzarella', 'butter', 'cream', 'egg', 'paneer', 'halloumi', 'curd']);
const PRODUCE = kw(['onion', 'shallot', 'garlic', 'ginger', 'pepper', 'chilli', 'chili', 'broccoli', 'cucumber', 'tomato', 'lemon', 'lime', 'spinach', 'lettuce', 'kale', 'cabbage', 'carrot', 'potato', 'zucchini', 'courgette', 'aubergine', 'eggplant', 'mushroom', 'avocado', 'celery', 'leek', 'cauliflower', 'pea', 'green bean', 'corn', 'dill', 'parsley', 'coriander', 'cilantro', 'basil', 'mint', 'thyme', 'rosemary', 'scallion', 'apple', 'banana', 'berry', 'orange', 'herb', 'rocket', 'arugula', 'radish', 'beetroot', 'squash', 'pumpkin', 'okra', 'bok choy']);
const PANTRY = kw(['rice', 'quinoa', 'lentil', 'pasta', 'oat', 'flour', 'sugar', 'honey', 'salt', 'cumin', 'turmeric', 'paprika', 'oregano', 'cinnamon', 'spice', 'bean', 'chickpea', 'tortilla', 'bread', 'wrap', 'pita', 'couscous', 'bulgur', 'nut', 'seed', 'sesame', 'soy', 'tahini', 'mustard', 'ketchup', 'mayo', 'maple', 'syrup', 'cornstarch', 'cornflour', 'yeast', 'garam masala', 'water']);

export function guessCategory(key, unit = '') {
  const t = (list) => list.some((re) => re.test(key));
  if (unit === 'can' || unit === 'jar' || t(PANTRY_FIRST)) return 'Pantry';
  if (t(MEAT)) return 'Meat, fish & tofu';
  if (t(DAIRY)) return 'Dairy & eggs';
  if (t(PRODUCE)) return 'Produce';
  if (t(PANTRY)) return 'Pantry';
  return 'Other';
}

export function isStaple(key, staples) {
  return staples.some((s) => normName(s) === key);
}

const WHOLE_UNITS = new Set(['', 'clove', 'head', 'can', 'jar', 'pack', 'slice', 'piece']);
/** You can't buy 1⅓ courgettes: round countable things up for the shop (cooking amounts stay exact). */
function shopQty(q, unit) {
  if (WHOLE_UNITS.has(unit)) return Math.ceil(q - 1e-9);
  if (unit === 'bunch' || unit === 'handful') return Math.ceil(q * 2 - 1e-9) / 2;
  return q;
}

/** view: 'all' or a session index. */
export function buildGrocery(plan, recipes, settings, view = 'all') {
  const byId = indexById(recipes);
  const map = new Map();
  const hidden = new Set();
  plan.sessions.forEach((sess, i) => {
    if (view !== 'all' && view !== i) return;
    for (const slot of visibleSlots(sess)) {
      const r = byId[sess[slot].id];
      if (!r) continue;
      const factor = mealsFor(slot, i, settings) / (+r.servings || 1);
      for (const line of ingredientLines(r.ingredients)) {
        const p = parseIngredient(line);
        if (!p || !p.key) continue;
        if (isStaple(p.key, settings.staples)) { hidden.add(p.short.toLowerCase()); continue; }
        let it = map.get(p.key);
        if (!it) {
          it = { key: p.key, name: p.short, cat: guessCategory(p.key, p.unit), units: new Map(), sources: new Set() };
          map.set(p.key, it);
        }
        if (p.qty != null) it.units.set(p.unit, (it.units.get(p.unit) || 0) + p.qty * factor);
        it.sources.add(r.name);
      }
    }
  });
  const items = [...map.values()].map((it) => ({
    key: it.key,
    name: it.name,
    cat: it.cat,
    qty: [...it.units].map(([u, q]) => formatQty(shopQty(q, u), u)).join(' + '),
    sources: [...it.sources],
  })).sort((a, b) => a.name.localeCompare(b.name));
  return { items, hiddenStaples: [...hidden].sort() };
}

/* ---------------- State ---------------- */

export function normalizeState(raw) {
  const s = raw && typeof raw === 'object' ? raw : {};
  const settings = { ...clone(DEFAULT_SETTINGS), ...(s.settings || {}) };
  settings.targets = { ...DEFAULT_SETTINGS.targets, ...(settings.targets || {}) };
  if (!Array.isArray(settings.sessions) || settings.sessions.length !== 2) settings.sessions = clone(DEFAULT_SETTINGS.sessions);
  if (!Array.isArray(settings.staples)) settings.staples = [...DEFAULT_SETTINGS.staples];
  const recipes = Array.isArray(s.recipes) ? s.recipes.filter((r) => r && r.id && r.name) : [];
  let plan = s.plan && Array.isArray(s.plan.sessions) && s.plan.sessions.length === 2 ? s.plan : emptyPlan();
  plan = clone(plan);
  plan.sessions = plan.sessions.map((x) => ({ ...emptySession(), ...x }));
  const grocery = { view: 'all', ticked: {}, extras: [], ...(s.grocery || {}) };
  return { version: 1, settings, recipes, plan, grocery };
}

export function removeRecipes(state, ids) {
  const gone = new Set(ids);
  state.recipes = state.recipes.filter((r) => !gone.has(r.id));
  for (const r of state.recipes) r.goesWith = (r.goesWith || []).filter((id) => !gone.has(id));
  for (const sess of state.plan.sessions) {
    for (const slot of SLOTS) if (gone.has(sess[slot].id)) sess[slot] = { id: null, locked: false };
  }
  return state;
}
