# Wispr meals: pass on the words, let Max ask

Problem: the Wispr logger works out calories by itself, and its instructions tell it to assume portions and oil.
Decision: one brain for food. The logger only copies what was said. Max and the app's checks (docs/plans/max-2.md) do the rest.
Considered and rejected: copying Max's rules into the logger. Two sets of food rules would drift apart, and the logger cannot see My sizes or ask on a card.

## Part A. App (ships first; harmless while the logger still sends the old form)
Files: `app/extra.js` (Wispr section), `app/ui/body.js` (waiting meals), `app/sw.js` (V), tests. No Supabase change.
1. New item form `{kind:"meal", said:"<his words>", date}`. `wlPlan` saves ONE entry `{type:'mealq', text:said, date, via:'wispr'}` with id `wlId(src)`. Max 2,500 characters. The forms `{usual}` and `{name,kcal,...}` keep working, for old files.
2. Max reads waiting meals when the app is open and signed in, from any tab, one at a time, once per session (today this only runs on the Fuel page).
3. Outcome for a `via:'wispr'` meal:
   - nothing missing, no bad numbers, and no food of the same name already logged that day: log it by itself, with Undo (his standing Wispr decision);
   - anything to ask, or a possible repeat: do not log. Show it to him.
   - Max down or signed out: it stays waiting and is tried again later. Nothing is lost.
   Meals he saved himself with "save for later" still wait for his tap, as now.
4. Logged meals get ids made from the waiting entry's id plus a number, so two open devices cannot log it twice. They carry `from`, `said` and `calc`.
5. Today, in the existing Wispr rows (no new card): "Meal: '<words>'. Max has a question" with "Answer" and "Dismiss". Answer opens Body, Fuel, that date, with the question card loaded. If he is signed out: "Waiting for Max".
6. Undo in the Wispr strip removes every meal with that `from`, and the waiting entry. Dismiss removes the waiting entry with Undo. Neither comes back on the next run.
7. The strip shows "Meal: rice, dal · 420 kcal" after logging.

## Part B. Logger instructions (a scheduled task change, needs his OK)
Only the meal text, the food exception and one switch-over line change. Time, model, connectors and every other kind stay.
- Replace the whole `meal` entry with:
  "meal: do NOT work out calories, portions or ingredients. Two forms:
   (a) {said: \"<his own words about that meal>\"} ONE ITEM PER MEAL OR SNACK, not per food. Copy his words exactly, with every amount, size, brand, oil, ghee, sugar, milk and \"no oil\" he mentioned. Leave out only talk that is not about the food. Never add, correct, translate or complete anything. If he mentions the same meal again with more detail, or corrects himself, include both sentences. No name, kcal, p, c or f.
   (b) {usual: \"<name>\"} only when he says he had one of his saved usual meals and names nothing extra. With extras, use form (a)."
- Replace the bracketed exception "(Food portions are the one exception ...)" with "(For food, never ask and never fill in: pass on his words. The app asks him.)"
- Add under STEP 1: "Meals in notes created before <switch-over time> were already handled: skip those meals."
  Reason: one item per meal instead of per food changes the numbering, so an old note read again could be logged twice or skipped.
- For meals use src "<noteId>#m<n>" so they never share numbers with other items.

## Order
A built and tested -> his OK -> A live -> his OK covers B -> B switched right after a scheduled run -> check the next run's file -> tell him the result.
Way back: restore the old instructions (kept in the session scratchpad, not in this public repo).

## Acceptance checks
- "150 g rice and 200 g curd" logs by itself (195 + 124 kcal) with Undo; Undo removes both and they do not return.
- "rice and dal" logs nothing; Today shows one question row; Answer opens the card on the right date; after Done and Log the row goes.
- A usual meal works as before. Old-form items work as before.
- Same food already logged that day: not logged by itself, row shown.
- Two pages open on the same data: one set of meals.
- Max off, busy, signed out: stays waiting, no error noise, tried again later.
- Dismiss and Undo survive a reload and a repeated file. Words from the note are escaped.
- Suites max2, body, meals_quick, wispr, today, living, unit; audit small 0, width 390; contrast 0. Screenshots of Today at 390 and 1366 looked at.
- Logger: new instructions tried by a stand-in on five invented notes before the switch; no calories and no added words in its output.
