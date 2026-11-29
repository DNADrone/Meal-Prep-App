// Run with: node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../logic.js';
import { sampleRecipes } from '../seed.js';

function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
}
const settings = structuredClone(L.DEFAULT_SETTINGS);

test('parses amounts and units', () => {
  assert.deepEqual(
    (({ qty, unit, key }) => ({ qty, unit, key }))(L.parseIngredient('200 g brown rice')),
    { qty: 200, unit: 'g', key: 'brown rice' },
  );
  assert.equal(L.parseIngredient('200g chicken').unit, 'g');
  assert.equal(L.parseIngredient('1.5 kg potatoes').qty, 1500);
  assert.equal(L.parseIngredient('½ bunch fresh dill').qty, 0.5);
  assert.equal(L.parseIngredient('1 1/2 cups rice').qty, 1.5);
  assert.equal(L.parseIngredient('2 heads broccoli').unit, 'head');
  assert.equal(L.parseIngredient('4 salmon fillets (600 g)').key, 'salmon fillet');
  assert.equal(L.parseIngredient('salt').qty, null);
  assert.equal(L.parseIngredient('3 cloves garlic, minced').key, 'garlic');
});

test('formats quantities', () => {
  assert.equal(L.formatQty(400, 'g'), '400 g');
  assert.equal(L.formatQty(1400, 'g'), '1.4 kg');
  assert.equal(L.formatQty(1000, 'ml'), '1 l');
  assert.equal(L.formatQty(1.5, ''), '1½');
  assert.equal(L.formatQty(2, 'head'), '2 heads');
  assert.equal(L.formatQty(0.5, 'bunch'), '½ bunch');
  assert.equal(L.formatQty(2.6667, 'tbsp'), '2⅔ tbsp');
});

test('scales a recipe to the meals needed', () => {
  const rice = sampleRecipes().find((r) => r.id === 's-rice'); // 200 g makes 4 servings
  const scaled = L.scaleIngredients(rice.ingredients, 8 / 4);
  assert.deepEqual(scaled[0], { name: 'Brown rice', qty: '400 g' });
});

test('shuffle keeps one stove and one oven main in each session', () => {
  const recipes = sampleRecipes();
  const byId = L.indexById(recipes);
  for (let seed = 1; seed <= 300; seed++) {
    const plan = L.shuffleWeek(L.emptyPlan(), recipes, settings, seeded(seed));
    for (const sess of plan.sessions) {
      assert.equal(L.methodWarning(sess, byId), null, `seed ${seed}`);
      const l = byId[sess.lunch.id];
      const d = byId[sess.dinner.id];
      assert.ok(['lunch', 'either'].includes(l.type));
      assert.ok(['dinner', 'either'].includes(d.type));
      assert.notEqual(l.id, d.id);
      assert.equal(byId[sess.shared.id].type, 'shared');
      assert.equal(byId[sess.side.id].type, 'side');
    }
    // no recipe repeats across the two sessions when there are enough recipes
    const ids = L.planIds(plan);
    assert.equal(new Set(ids).size, ids.length, `seed ${seed}: ${ids}`);
  }
});

test('locked dishes survive a shuffle and the other main follows the rule', () => {
  const recipes = sampleRecipes();
  const byId = L.indexById(recipes);
  let plan = L.shuffleWeek(L.emptyPlan(), recipes, settings, seeded(7));
  plan.sessions[0].dinner = { id: 's-salmon', locked: true }; // oven
  for (let seed = 1; seed <= 100; seed++) {
    plan = L.shuffleWeek(plan, recipes, settings, seeded(seed));
    assert.equal(plan.sessions[0].dinner.id, 's-salmon');
    assert.ok(L.fitsMethod(byId[plan.sessions[0].lunch.id], 'stove'));
  }
});

test('reroll changes the dish and respects the stove/oven rule', () => {
  const recipes = sampleRecipes();
  const byId = L.indexById(recipes);
  for (let seed = 1; seed <= 100; seed++) {
    const plan = L.shuffleWeek(L.emptyPlan(), recipes, settings, seeded(seed));
    const before = plan.sessions[1].lunch.id;
    const next = L.rerollSlot(plan, 1, 'lunch', recipes, settings, seeded(seed + 1000));
    assert.notEqual(next.sessions[1].lunch.id, before);
    assert.equal(L.methodWarning(next.sessions[1], byId), null);
  }
});

test('avoids last week’s recipes when a new week starts', () => {
  const recipes = sampleRecipes();
  const week1 = L.shuffleWeek(L.emptyPlan(), recipes, settings, seeded(3), new Date(2026, 10, 24));
  const week2 = L.shuffleWeek(week1, recipes, settings, seeded(4), new Date(2026, 11, 1));
  assert.notEqual(week1.weekKey, week2.weekKey);
  assert.deepEqual(week2.prevIds, L.planIds(week1));
});

test('works with too few recipes and warns instead of failing', () => {
  const recipes = sampleRecipes().filter((r) => ['s-stirfry', 's-dal', 's-rice'].includes(r.id));
  const byId = L.indexById(recipes);
  const plan = L.shuffleWeek(L.emptyPlan(), recipes, settings, seeded(1));
  assert.equal(plan.sessions[0].lunch.id, 's-stirfry');
  assert.equal(plan.sessions[0].dinner.id, 's-dal');
  assert.match(L.methodWarning(plan.sessions[0], byId), /stove/);
  assert.equal(plan.sessions[0].side.id, null);
});

test('grocery list combines and scales ingredients, hides staples', () => {
  const recipes = sampleRecipes();
  const plan = L.emptyPlan();
  plan.sessions[0] = { ...plan.sessions[0], lunch: { id: 's-stirfry' }, dinner: { id: 's-salmon' }, shared: { id: 's-rice' }, side: { id: 's-cucumber' }, sideOn: true };
  plan.sessions[1] = { ...plan.sessions[1], lunch: { id: 's-fajitas' }, dinner: { id: 's-dal' }, shared: { id: 's-quinoa' }, side: { id: 's-tomato' }, sideOn: false };
  const { items, hiddenStaples } = L.buildGrocery(plan, recipes, settings, 'all');
  const get = (k) => items.find((x) => x.key === k);
  assert.equal(get('chicken breast').qty, '1.4 kg'); // 400 g × 2 + 600 g × 1
  assert.equal(get('brown rice').qty, '400 g');
  assert.equal(get('quinoa').qty, '270 g');
  assert.equal(get('chicken breast').cat, 'Meat, fish & tofu');
  assert.equal(get('coconut milk').cat, 'Pantry');
  assert.equal(get('red bell pepper').cat, 'Produce');
  assert.ok(!get('tomato'), 'side switched off is not on the list');
  assert.ok(hiddenStaples.includes('olive oil'));
  assert.ok(!get('water'));
  // whole items are rounded up for shopping: 1 (stir-fry ×2 → 2) + 2 (salmon) + 2 (fajitas) = 6
  assert.equal(get('red bell pepper').qty, '6');
  const tofuPlan = structuredClone(plan);
  tofuPlan.sessions[0].lunch = { id: 's-tofu' }; // serves 3, needed for 4 → 1⅓ courgettes
  assert.equal(L.buildGrocery(tofuPlan, recipes, settings, 0).items.find((x) => x.key === 'courgette').qty, '2');
  const cook2 = L.buildGrocery(plan, recipes, settings, 1).items;
  assert.equal(cook2.find((x) => x.key === 'chicken breast').qty, '600 g');
});

test('day macros count the shared dish twice', () => {
  const recipes = sampleRecipes();
  const byId = L.indexById(recipes);
  const sess = { ...L.emptySession(), lunch: { id: 's-stirfry' }, dinner: { id: 's-salmon' }, shared: { id: 's-rice' }, side: { id: 's-cucumber' } };
  assert.equal(L.dayMacros(sess, byId, settings).kcal, 480 + 520 + 220 * 2 + 60);
});

test('weekKey treats Sunday as planning next week', () => {
  assert.equal(L.weekKey(new Date(2026, 10, 29)), '2026-11-30'); // Sun → Mon 30 Nov
  assert.equal(L.weekKey(new Date(2026, 11, 2)), '2026-11-30'); // Wed
  assert.equal(L.eatRange(0, 4), 'Mon–Thu');
  assert.equal(L.eatRange(4, 3), 'Fri–Sun');
});
