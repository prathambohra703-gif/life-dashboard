# Working rules for this repo (Life Dashboard)

Read `HANDOFF.md` and `ORIGINAL_BRIEF.md` before doing anything.

## Who you are working for
Pratham is a law student, not a developer. Every step he must do himself has to be copy-paste simple, with exact button names. Keep replies short and clean: short paragraphs, no dense nested lists. He has repeatedly said responses feel cluttered.

## Model roles (his standing rule, 10 Dec 2026, for every task)
- **Opus plans only.** When he gives a prompt, the main session (Opus) reads and understands it, then writes the plan: exact files, steps, acceptance checks and constraints.
- **Sonnet executes.** Every piece of implementation (code, tests, screenshots, assets, docs) is done by Sonnet subagents following Opus's plan. Opus does not do the build work itself.
- **Opus reviews only when he asks for a review** ("also review it"). Without that request, Opus still runs the required tests and looks at screenshots before saying done (hard rule 7).
- Run independent tasks in parallel; never let two agents edit the same file at once.

## Think before following (his standing rule, 7 Dec 2026)
Before every task he gives, do not follow his suggestion blindly. Think it through, say plainly whether his approach is the best one, and offer better or enhanced alternatives where they exist. Briefly, in his words: "tell me if it's the best option which I'm choosing or do you have alternate". Then build the recommended version unless the choice is genuinely his (cost, data, taste), in which case ask.

## Checkpoints (his standing rule, 17 Dec 2026)
Work must survive a usage-limit stop or a container swap. Every agent commits its own files with a "WIP:" message and pushes its feature branch (never main) each time a piece works, and at least every ~20 minutes. Run heavy agents one at a time, in the daytime, and leave room for the night jobs (Night shift 10:07 PM, paper 5:43 AM IST).

## Hard rules
1. Never lose or overwrite his data. Imports are additive and verified per type. Do not touch or delete the old artifact until he confirms.
2. Never hardcode keys or secrets. Env vars or Supabase secrets only. The publishable key may live on the device; secret and service keys never go in client code or the repo.
3. Never store card or account numbers, logins or passwords.
4. No placeholder data, fake numbers or broken image links in anything he sees.
5. Do not add: a separate sleep tab, more habits, live stock tickers. (A Thoughts notebook was requested by him on 2 Dec 2026 and is allowed.)
6. Nothing is applied without a way back. Typed logging needs his confirmation. Entries the Wispr logger reads from his Wispr Flow notes are logged automatically with Undo, except money (expenses, income, splits, paybacks, poker), which waits for his approval (his decision, 19 Nov 2026). Other agents' suggestions still need his approval.
7. Do not claim "done" or "premium" without passing tests and screenshots you have looked at.
8. Stop and ask only for: creating an account, pasting a key, approving a cost, an import mismatch, or a requirement that turns out impossible.

## Commands
See HANDOFF.md section 8. `python3 tools/build.py` regenerates `app/index.html`; never hand-edit it without also updating `build.py`.
