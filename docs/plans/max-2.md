# Max 2: assume nothing

Owner's rule: "when I explicitly mention something then only use it, do not assume anything."
Max reads and names food. The APP checks every amount against his words, asks for what is missing, and does the arithmetic.
Nothing is logged without his tap. Nothing goes to `main`. No change to Supabase, the `max` edge function, or the Wispr logger.

## Files
- `app/ui/body.js` (Max section only) and `app/ui/design.css` (append only).
- `tools/tests/test_max2.py` (new), `tools/tests/test_body.py`, `tools/tests/test_meals_quick.py`, and the mock Max reply in the tests' helper: update to the new reply shape. Never weaken a check just to pass it.
- `app/sw.js`: bump V. Do not touch `app/extra.js`, `app/index.html`, `tools/build.py`.
- Do not copy from branch `claude/max-calories`: that idea was rejected.

## 1. What Max returns (strict JSON)
{"items":[{
 "name":"", "kind":"raw|plain|cooked|fried|packaged|drink|usual",
 "base":"exact name of a STAPLES line, or empty",
 "amount":{"n":2,"unit":"piece|g|ml|katori|bowl|plate|glass|cup|scoop|tsp|tbsp|serving","quote":"his exact words for the amount, or empty"},
 "size":{"grams":0,"quote":"his exact words for the size or weight, or empty"},
 "unit_grams":0,
 "per100":{"kcal":0,"p":0,"c":0,"f":0},
 "adds":[{"what":"oil|ghee|butter|sugar","tsp":0,"quote":"his exact words"}],
 "kcal":0,"p":0,"c":0,"f":0
}],"note":"","save_name":""}
- `unit_grams`: Max's typical grams for ONE unit. It is only a suggestion for the question's options; the app never uses it silently except under the small-item rule.
- `per100` is WITHOUT any added oil, ghee, butter or sugar for kinds raw, plain, cooked, drink. For fried and packaged it is the food as eaten.
- Total kcal/p/c/f are used ONLY for kind "usual" (saved meals, exact numbers).
- `adds` holds only what he said. If he said it without an amount, tsp is null.
- Prompt text says plainly: never add oil, ghee, butter, sugar, milk, a side dish or a portion he did not mention; leave the quote empty instead of guessing. Remove "mess sabzi has oil", remove the "recently logged meals, reuse these numbers" block, remove "estimate the typical portion". Keep usual meals, date and time, photo line, vegetarian line. Whole prompt under 19,000 characters.

## 2. The app's checks: new pure function `mxPlan(reply, saidText, sizes, hasPhoto)` -> {items, asks, note, saveName}
`saidText` is his text plus every answer and correction. Compare quotes after lower-casing, collapsing spaces and removing punctuation.
1. A quote not found in saidText counts as empty (with a photo, the quote "photo" is allowed). An `adds` entry whose quote is empty or not found is DROPPED.
2. Count: no valid amount quote -> ask "How much {name}?", or "How many {name}s?" (plural) for pieces. Raw, fried and packaged food is offered grams, not katori.
3. Weight in grams:
   - unit g/ml: n. unit tsp 5, tbsp 15.
   - valid `size.quote` with grams: use it (times n for pieces).
   - A general size applies only to kinds plain, cooked and drink. katori: `sizes.katori` or 150 (a named household measure, shown on the card). bowl, glass, cup, serving, scoop: `sizes[unit]` if saved, otherwise ask, with "Remember this" on by default.
   - Kinds raw, fried and packaged (katori, bowl, glass, cup, serving, scoop), and a plate of ANY kind: asked per food in grams ("How big is one bowl of bhujia?") and remembered in `sizes.pieces` under food + unit ("bhujia bowl"). Options are 0.75, 1 and 1.4 times unit_grams, rounded to 5 g; only the number box without unit_grams. There is no general plate size.
   - piece: `sizes.pieces[key(name)]` if saved, otherwise ask small / medium / large once and remember. Options are 0.75, 1 and 1.4 times unit_grams, rounded to 5 g, shown with grams. The question is "How big is one piece of {name}?", "How big is one slice of brown bread?" for bread, and "How big is one roti?" for obvious single things (roti, puri, dosa, idli and the like).
   - "Phulka / roti" counts grams of ATTA: small 20, mess size 25, large 35.
4. Small-item rule: if the whole item is under 60 kcal at unit_grams, do not ask its size; use unit_grams and show "counted as about N g". A missing count is still asked.
5. Oil: kind "cooked" with no oil/ghee/butter in `adds` -> ask "Oil in the {name}?" None 0 / Light 1 tsp / Oily 2 tsp / Very oily 3 tsp, per katori (150 g), scaled by weight. "No oil" covers only the dish it was said about (same test for dropping an oil add; ghee and butter he mentions always stay). His raw words are cut into clauses at commas, full stops, semicolons, new lines, plus signs, "and", "aur", "but". A clause with "no oil", "without oil", "without any oil", "no added oil", "bina tel" or "oil free" covers an item only if it contains a word of that item's name (plurals trimmed; words under 3 letters and sabzi/sabji/curry ignored unless that is the whole name). If it names only "sabzi" and exactly one item is a sabzi, it covers that one. If it names no item and is the last clause of that message, or says everything/anything/all/sab/whole meal, it covers all. If one clause names several dishes, the phrase covers only the one named nearest before it (nearest after it when the phrase comes first, or for "no oil in the ..."). In any doubt it covers nothing and the app asks. Kinds raw, plain, fried, packaged, drink are never asked about oil.
6. An add with a null tsp -> ask 1, 2 or 3 tsp. The answer is the TOTAL for that item unless his quote says "each"; without "each" the question shows "In total, for all of it."
7. Staples: if `base` matches a STAPLES line, its per100 replaces Max's. Exception: a weight he states for roti (in g, or as a size per piece) is COOKED weight, 255, 9, 52, 1.3 per 100 g, unless he says atta, aata, flour or dry (in a clause about the roti, or one about no dish). Tapped or remembered piece sizes stay grams of atta.
8. Sums check on Max's own per100 (not staples; skip kinds raw and packaged): if 4p+4c+9f is over kcal by more than 5%, use 4p+4c+9f. Reject per100 outside 0 to 900 kcal, or p+c+f over 105 g: ask Max again once, then show the item with an empty kcal box for him to fill.
9. Total = per100 x grams/100 + adds. One tsp: oil or ghee 45 kcal, 5 g fat; butter 36 kcal, 4.1 g fat; sugar 16 kcal, 4 g carbs. Round kcal to 1, macros to 0.1.
Asks with the same unit are merged (one question for "bowl" even if two foods use it).

10. Tea and coffee (name has chai, tea, coffee, kaapi, latte or cappuccino; not packaged, a bottle or can, a biscuit or a cake): Max's per100 is ignored; black is 1 kcal, 0 p, 0.2 c, 0 f per 100 ml. The same card asks "Milk in the chai?" None / A little 25% / Half 50% / All milk 100%, or ml of milk. Milk is toned milk and replaces that share: "200 ml chai: 100 ml milk 58 + 100 ml tea 1 + 1 tsp sugar 16 = 75". No question when his words about that drink say black, no milk, without milk, green tea or lemon tea (no milk), or state the ml of milk. If he mentions milk (milk tea, doodh wali chai, latte, cappuccino) there is no None. A "milk" item Max lists that he did not name separately is dropped. Editing the ml keeps the share. Sugar only as said.

STAPLES per 100 g: kcal, p, c, f (no added fat unless fried)
Rice cooked 130,2.7,28.2,0.3 | Phulka / roti (atta) 341,12.1,69.4,1.7 | Dal cooked 75,4.8,12.5,0.5 | Rajma or chana gravy 105,6,17.5,1 | Sambar 50,2.4,8.8,0.4 | Mixed veg sabzi 55,2.2,10.5,0.3 | Aloo sabzi 85,2,19,0.2 | Paneer 290,18,4,22 | High protein paneer 250,25,3.5,15 | Curd 62,3.3,4.7,3.3 | Milk toned 58,3.2,4.7,3 | Milk full cream 86,3.3,4.8,6 | Oats dry 389,16.9,66.3,6.9 | Almonds 579,21.2,21.6,49.9 | Idli 135,4.3,28.5,0.4 | Dosa plain 165,3.9,34,1.2 | Poha cooked 130,2.6,28.5,0.4 | Upma cooked 110,3.4,22.5,0.6 | White bread 265,8.5,50,3.2 | Brown bread 250,9.5,46,3.2 | Puri fried 350,6.5,42.5,17.5 | Potato boiled 87,1.9,20.1,0.1 | Bhujia 560,13,42,38
Idli, dosa, poha, upma and all sabzi, dal, gravies are kind "cooked"; rice, phulka and bread are "plain". The prompt also says: any dry or light food out of a packet (namkeen, chips, bhujia, popcorn, makhana, cereal, biscuits, sweets) is "packaged" even if loose; fruit, salad, nuts and seeds are "raw". And: "For tea and coffee, never include milk in per100; the app asks about milk."

## 3. The card
1. Text box as now. While `asks` is not empty: heading "Max needs to know", every question together, each a row of chips (44 px) plus a small number box with its unit for "something else". A "Remember this" checkbox only on size questions. One button: "Done". Answers are applied by the app with NO new call to Max. All asks must be answered; unanswered ones are pointed out.
2. Then "Here is what I understood": for each item one plain line, e.g. "Rice, 150 g, 2 tsp oil", the kcal large, P/C/F small, and a muted working line, e.g. "150 g rice 195 + 2 tsp oil 90 = 285". An item with no STAPLES line (not usual, not rejected) also shows one muted line "Max's figure: 264 kcal per 100 g" ("per 100 ml" for drinks), hidden once he types his own numbers. Remembered or small-item sizes are named: "your bowl, 250 ml".
3. "Edit" on an item opens grams, tsp of oil and the four numbers. Changing grams or oil recalculates at once; typing kcal by hand wins and shows "your number". Remove (x) per item.
4. "Not right? Tell Max" one-line box and "Fix it": sends his original text, current items and the correction to Max; corrections add to saidText; answers already given are kept.
5. Buttons as now: "Log to <day>", "Log + save as usual", "Clear". If a food of the same name is already logged that day, show "Already logged on this day" on it.
6. "My sizes" small link under the box: sheet listing remembered sizes (katori, bowl, glass, cup, serving, scoop, then per food, e.g. "Bowl of bhujia") with number boxes and remove. Saved with saveCfg({mxSizes:{...}}), additive, never overwriting other config.
Each logged meal keeps today's fields and adds `said` (his exact words, max 300) and `calc` (the working line, max 160). Old meals are untouched. Undo as now.

## 4. Other Max paths
- Saved-for-later meals: same check. If there are asks, show "Max has a question" and an "Answer" button which loads it into the card for that date; logging or Undo handles the waiting entry as now.
- New usual meal: a missing amount leaves that row's kcal empty and the message names the ingredient. No typical amounts.
- Existing error, offline and signed-out messages stay.

## 5. Look
Current dark + sage theme, existing classes (card, pend, chip, btn, muted). No new colours. Text 12 px or more, targets 44 px, no sideways scroll at 390 or 360.

## 6. Acceptance checks (test_max2.py)
- "150 g rice" = 195, no oil, no questions. Max returning an unsaid oil add is dropped. "rice cooked in oil" asks how many tsp; 2 = 285.
- "1 bowl rice" asks bowl size; 250 remembered; the next bowl is not asked; My sizes shows it and removing it asks again.
- "2 phulkas" asks size once; mess size = 171 (2 x 25 g atta at 341); "with ghee" asks tsp; "half tsp ghee each" = +45 with no question.
- "1 katori aloo sabzi" asks oil: None 128, Light 173, Oily 218. "no oil" does not ask.
- "half a cucumber" asks nothing. "rice" alone asks how much.
- A made-up quote is treated as missing. per100 240 kcal with macros of 262 becomes 262. per100 of 2000 is rejected.
- Three items with four questions make ONE Max call. Editing grams recalculates with no call. "Fix it" makes one call and keeps earlier answers.
- Usual meal: exact saved numbers, no questions. Photo: allowed quote "photo".
- `said` and `calc` saved; Undo removes everything; old meals unchanged; saved-for-later with a question works.
- Names, notes and quotes from Max are escaped.
- Full existing suites body, meals_quick, wispr, today, living; tools/audit.py small 0 and scrollWidth 390; tools/contrast.py 0 failures.
- Screenshots looked at: questions, result, edit open, My sizes; phone 390 and laptop 1366.
