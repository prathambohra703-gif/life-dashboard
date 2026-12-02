# Food table audit

Scope: all 154 rows of the food table (`REF`). Source of truth for the edits is `tools/build.py` (the original `tools/old.html` is git-ignored, so the fixes are applied there as `rep(...)` patches). Never hand-edit `app/index.html`.

Method: for every row, kcal was compared with 4P + 4C + 9F (tolerance 10%) and the per-serving numbers were compared with USDA FoodData Central, IFCT 2017 and typical Indian portion sizes.

Result: every row passed the energy check (only Black coffee, 5 vs 4 kcal, is off by a rounding amount). Realistic-portion problems and vague or misleading serving texts were fixed below. 12 existing rows changed, 3 rows added.

## Rows changed (old to new)

| Row | Old | New | Reason |
|---|---|---|---|
| Banana | 1 medium (about 100 g peeled), 92 kcal, P1.1 C22.5 F0.3 | 1 medium (about 118 g peeled), 105 kcal, P1.3 C26.5 F0.4 | USDA medium banana is 118 g peeled, 105 kcal. Old row was a small banana. |
| Dates | khajoor, medjool dates; 3 pieces (about 24 g) | alias medjool removed; "3 dates (about 24 g, regular dried)" | Medjool dates weigh about 24 g each, so the old row undercounted them 3x. Numbers for regular dates are unchanged. |
| Roti with ghee | 1 medium roti plus 1 tsp ghee | 1 medium (about 45 g, with 1 tsp ghee) | No weight in the serving text. Numbers unchanged. |
| Vada pav | 1 (vada 60 g plus pav plus chutney) | 1 vada pav (about 130 g: vada 60 g, pav, chutney) | No total weight; the estimator would have read "60 g" as the portion. Numbers unchanged. |
| Pav bhaji with 2 pav | 1 plate (bhaji 250 g, 2 pav, butter) | 1 plate (about 330 g: bhaji 250 g, 2 pav, butter) | The first weight in the text was only the bhaji. Numbers unchanged. |
| Pani puri 6 pieces | 6 puris with filling and water | 6 puris (1 plate, about 120 g with filling and water) | Vague serving; now counted per puri and weighed. |
| Sev puri | 1 plate (6 pieces) | 6 pieces (1 plate, about 120 g) | Explicit count and weight, so "6 sev puri" is one plate and "1 plate" also works. |
| Dahi puri | 1 plate (6 pieces) | 6 pieces (1 plate, about 120 g) | Same as above. |
| Veg sandwich | 2 slices, veg, butter, chutney | 1 sandwich (2 slices, about 150 g with veg, butter, chutney) | No weight. Numbers unchanged. |
| Grilled cheese sandwich | 2 slices, 2 cheese slices, butter | 1 sandwich (2 slices, about 130 g with 2 cheese slices, butter) | No weight. Numbers unchanged. |
| Oats porridge in toned milk | 40 g oats cooked in 200 ml toned milk | 1 bowl (about 240 g: 40 g oats cooked in 200 ml toned milk, no sugar) | The only weight was dry oats, so "1 bowl" or "100 g" would have scaled wrongly. Numbers unchanged. |
| Maggi masala noodles 1 pack | 1 pack (70 g dry, prepared with water, no extras) | adds "about 250 g prepared" | Clarified. Numbers unchanged. |

## Rows added

| Row | Serving | kcal / P / C / F | Reason |
|---|---|---|---|
| Egg boiled | 1 egg (about 50 g, boiled) | 78 / 6.3 / 0.6 / 5.3 | The table had no egg at all, so "2 eggs" matched nothing. USDA large boiled egg. |
| Egg omelette | 1 omelette (2 eggs, about 120 g, with 1 tsp oil) | 195 / 12.6 / 1.5 / 15 | Common breakfast item; 2 eggs plus a teaspoon of oil. |
| Dates medjool | 1 piece (about 24 g) | 66 / 0.4 / 18 / 0 | USDA Medjool date. |

## Rows checked and left alone

Almonds (10 pieces, 12 g, 73 kcal) is correct per USDA (about 579 kcal per 100 g); the bug was in the quantity maths, not the numbers. Roti, rice, dal, paneer dishes, snacks, sweets, biscuits, drinks, milks, fruit and cereals all agreed with USDA / IFCT within about 10% and with typical portions.
