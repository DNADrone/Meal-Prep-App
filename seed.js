// Sample recipes for testing. They are marked `sample: true` and can be removed in Settings.
// Macros are rough placeholders.

export function sampleRecipes() {
  const R = (id, name, type, method, servings, kcal, protein, carbs, fat, ingredients, notes, goesWith = []) => ({
    id, name, type, method, servings, kcal, protein, carbs, fat,
    ingredients: ingredients.join('\n'), notes, goesWith, sample: true,
  });
  return [
    R('s-stirfry', 'Chicken stir-fry', 'lunch', 'stove', 2, 480, 42, 38, 14, [
      '400 g chicken breast', '1 head broccoli', '1 red bell pepper', '3 spring onions', '15 g fresh ginger',
      '2 cloves garlic', '2 tbsp soy sauce', '1 tbsp rice vinegar', '1 tsp sesame oil',
    ], 'Cook the chicken in 2 batches on high heat so it browns. Add the sauce in the last minute.', ['s-rice']),

    R('s-salmon', 'Baked salmon & veg', 'dinner', 'oven', 4, 520, 38, 22, 28, [
      '4 salmon fillets (600 g)', '2 heads broccoli', '2 red bell peppers', '1 red onion', '1 lemon',
      '2 tbsp olive oil', '2 tsp smoked paprika',
    ], '220 °C. Veg in first for 10 min, then add the salmon for 12–15 min. Keeps 4 days in the fridge.', ['s-rice', 's-quinoa']),

    R('s-fajitas', 'Sheet-pan chicken fajitas', 'either', 'oven', 3, 510, 40, 35, 20, [
      '600 g chicken breast', '2 red bell peppers', '1 red onion', '2 tbsp fajita seasoning', '1 tbsp olive oil', '6 tortillas',
    ], '200 °C for 25 min on one tray. Warm the tortillas on the day.', ['s-rice']),

    R('s-dal', 'Red lentil dal', 'dinner', 'stove', 3, 430, 24, 52, 12, [
      '300 g red lentils', '1 can coconut milk', '1 onion', '3 cloves garlic', '15 g fresh ginger',
      '1 tsp ground turmeric', '1 tsp ground cumin', '500 ml water',
    ], 'Simmer 20 min, stirring often. It thickens in the fridge, so add a splash of water when reheating.', ['s-rice', 's-quinoa']),

    R('s-meatballs', 'Turkey meatballs in tomato sauce', 'either', 'both', 4, 460, 36, 30, 20, [
      '500 g turkey mince', '1 egg', '30 g breadcrumbs', '2 cans chopped tomatoes', '1 onion', '2 cloves garlic',
      '1 tsp dried oregano', '40 g parmesan',
    ], 'Bake at 200 °C for 18 min, or brown in a pan and simmer in the sauce for 15 min.', ['s-quinoa', 's-sweetpotato']),

    R('s-tofu', 'Tofu & veg traybake', 'lunch', 'oven', 3, 440, 24, 40, 20, [
      '400 g firm tofu', '1 sweet potato', '1 red bell pepper', '1 courgette', '2 tbsp soy sauce',
      '1 tbsp maple syrup', '1 tbsp olive oil',
    ], 'Press the tofu for 10 min first. 210 °C for 30 min, turning halfway.', ['s-rice']),

    R('s-beef', 'Beef & broccoli', 'dinner', 'stove', 4, 500, 40, 30, 22, [
      '600 g beef strips', '2 heads broccoli', '4 tbsp soy sauce', '1 tbsp honey', '2 cloves garlic',
      '15 g fresh ginger', '1 tbsp cornflour',
    ], 'Sear the beef in batches. Steam the broccoli separately so it stays green.', ['s-rice']),

    R('s-rice', 'Brown rice', 'shared', 'other', 4, 220, 5, 45, 2, [
      '200 g brown rice', '500 ml water',
    ], 'Rice cooker, brown rice setting. Spread it out to cool before it goes in the fridge.'),

    R('s-quinoa', 'Lemon quinoa', 'shared', 'stove', 4, 220, 8, 39, 4, [
      '180 g quinoa', '360 ml water', '1 lemon', '½ bunch fresh dill',
    ], 'Rinse first. Simmer 15 min, then rest 5 min with the lid on. Stir in lemon and dill.'),

    R('s-sweetpotato', 'Roasted sweet potato', 'shared', 'oven', 4, 180, 3, 38, 3, [
      '800 g sweet potato', '1 tbsp olive oil', '1 tsp smoked paprika',
    ], '1 cm cubes, 220 °C for 30 min. Shares the oven well with other trays.'),

    R('s-cucumber', 'Cucumber salad', 'side', 'nocook', 4, 60, 2, 8, 3, [
      '2 cucumbers', '1 red onion', '½ bunch fresh dill', '2 tbsp rice vinegar',
    ], 'Keep the dressing in a separate pot and add it on the day.'),

    R('s-tomato', 'Tomato & herb salad', 'side', 'nocook', 4, 70, 2, 8, 4, [
      '4 tomatoes', '1 bunch fresh parsley', '1 lemon', '1 tbsp olive oil',
    ], 'Chop the tomatoes on the day if you can. Herbs and dressing keep well separately.'),
  ];
}
