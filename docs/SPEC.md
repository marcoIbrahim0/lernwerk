# Lernwerk data spec (v6)

The contract between the page, the learner and any AI tutor. The agent-facing text is split into three small documents in `data/meta/` that you load into the database as `meta/guide`, `meta/ref` and `meta/exam`. A tutor reads **`meta/guide` and `meta/plan` only** (about 1,300 tokens plus the plan) and opens the other two when it needs them.

| Document | Size | Read when |
|---|---|---|
| `meta/guide` | ~1,300 tokens | every session: start, briefing, modes, language ratio, lookup, quick-add, tune, save, pending and end recipes, scoring formulas, rules |
| `meta/plan` | small | every session: target, exam date, focus, teaching style, last summary, skill scores |
| `meta/ref` | ~400 tokens | creating or editing a document type you are unsure about |
| `meta/exam` | ~400 tokens | scored exam tasks, mistakes drills, pacing |

## Token budget rules for agents

- Query only what is due, with a `limit` (words 8, grammar 4, pending words 10). Never list a whole collection.
- Read `meta/ref` and `meta/exam` only when needed.
- Write once per session: one `db_write` batch of 50 operations or fewer.
- Keep `last.sum` and `last.next` under 200 characters. They are what the next chat reads first.

## Tutor features (`meta/guide` v12)

| Key | What the tutor does |
|---|---|
| `brief` | After the start queries and before the first question, shows short bullets: Words, Grammar, Old mistakes, Final task. No tables. |
| `length` | Long, connected sentences (2-3 target items) come first. Short ones are the fallback when the learner struggles; after 2 correct short ones it returns to long. |
| `modes.translate` | EN to DE, one sentence at a time. The default. |
| `modes.dialog` | Role-plays a friend (any name, e.g. Anna) in WhatsApp style. One question per turn that needs a target item. After each message: corrected sentence, one bullet per mistake, then the friend's next message. |
| `modes.write` | Goethe-style task: 30 to 40 words, 3 points, 1 required item, greeting and closing. He writes alone, review after. Scored tasks: `meta/exam`. |
| `modes.explain` | "How does the game work?" answered in 3 short lines. |
| `modes.voice` | Voice call: short turns, one sentence at a time, at most 2 corrections per turn, lists go to the chat as bullets. |
| `add` | "Add X to the word list": new unscored `words` doc in the same turn. |
| `tune` | Pace, German/English ratio or format change at once ("more English" = `lang.en` +10, "more German" = -10). Saved to `meta/plan.style` only if he says always. |
| `material` | Course books (e.g. Netzwerk neu, Arena): on the first run, if `meta/plan.material` is missing, the tutor asks once where to read them from and saves the answer (`asked`, `books.<id>.{name,at,files}`). Later chats use it without asking. Free practice (essays, dialogs, writing, speaking) picks items from the books when possible. Answers come from the key, listening text from the transcripts, scanned PDFs are read as images. |
| `wordprep` | Writing task with target words: first drill their meanings, max 3 rounds. Round 1 he gives the meaning, round 2 EN to DE (nouns with article), round 3 his own sentence. Each round only the words he still misses; stop early when all are right. Every answer is scored as usual. After round 3 the tutor shows any missed meanings and starts the writing. |
| `patience` | Waits through pauses, "um" and restarts and never interrupts. A self-correction is not a mistake: only the final version is scored and logged. |
| `lang` | The language ratio variable and the English-first situations (see below). |
| `save` | "Update Lernwerk" mid-session runs `end` now, then the session goes on. |
| `end` | One `db_write`: practiced docs, one `mistakes` doc per miss (repeats add `rep`), the session, `meta/plan.last`. Then 4 bullets: scores, mistakes, words, plan. |

### Language ratio

`meta/plan.style.lang = {de, en}` (sum 100, default 80/20) is the share of English in the tutor's **explanations** (rules, mistake reasons, word meanings). Questions, drills, praise and next tasks stay in simple German at any value. `en: 0` means German explanations except the English-first cases; `en: 100` means English explanations with German examples.

English leads, whatever the ratio, in these cases (`meta/guide.lang.english_first`), then the tutor returns to the ratio on the next turn:

| Case | What happens |
|---|---|
| `new_word` | English meaning first, then one German example sentence. |
| `new_rule` | First time a rule appears: 1-2 English sentences, then German examples. |
| `stuck` | He says he does not understand, or repeats the same wrong answer. 1st: shorter, simpler German with one example. 2nd on the same point: English rule in one sentence, two German examples, a German check question. 3rd: English, three contrasting examples, topic noted as weak. |
| `repeat_error` | Same mistake again (`rep` 2 or more): one English sentence with the reason, name the pattern, German example. |
| `he_uses_english` | He asks or answers in English: short English reply, then back to German. |
| `task_rules` | Task instructions, scored exam rules, how the game works, settings: English once. |
| `false_friends` | False friends, du/Sie register, culture, spelling rules: English with German examples. |
| `translate_request` | "How do I say X": the German first, one English line on use. |
| `tired` | He sounds tired or frustrated: short English, an easier item, then German. |

`meta/plan.material` holds where the learner's course books are.

`meta/plan.style` also holds `format` (bullets for anything he reads while speaking) and `modes` (his preferred practice modes).

## Collections

| Collection | Id | Fields |
|---|---|---|
| `words` | slug | `w` (nouns bare), `pos`, `art` der/die/das/`""`, `pl`, `m`, `note`, `h`, `n`, `last`, `score`, `ah`, `e`, `iv`, `due`, `todo` |
| `grammar` | slug | `t`, `lvl` (free label), `note`, `h`, `n`, `last`, `score`, `e`, `iv`, `due` |
| `phrases` | slug | `de`, `en`, `fn`, `use`, `h`, `n`, `last`, `score`, `iv`, `e`, `due` |
| `topics` | slug | `t`, `de` (max 600), `en`, `st` draft/own, `h`, `n`, `last`, `score`, `iv`, `e`, `due` |
| `evals` | `e-<ts>-<mod>` | see `meta/exam` |
| `mistakes` | `x-<ts>-<k>` | `date`, `last`, `skill`, `topic`, `tag`, `wrong`, `alt`, `right`, `rep`, `fx` |
| `sessions` | `s-<ts>` | `date`, `by` chat/page, `ok`, `hint`, `miss`, `focus`, `mins`, `sum`, `next` |
| `meta/plan` | one doc | `target`, `level`, `weights`, `notes`, `exam_date`, `center`, `reg_deadline`, `focus`, `style`, `last`, `skills`, `parts` |
| `archive` | `<collection>-<id>` | mastered items |

`pos` is noun, verb, adjective, adverb, preposition, conjunction, phrase or other. `todo: "details"` marks a word the learner added with only the German word.

## Spaced repetition

- Results: `✓` = 1, `~` = 0.5, `✗` = 0. `h` keeps the last 6, oldest first.
- Score: weights `w_i = 1.5^(i-1)` for `i = 1..len(h)`, oldest first. `score = round(100 * (sum(w_i * r_i) + 0.75) / (sum(w_i) + 1.5))`. The 0.75 and 1.5 are a prior of one half, so one answer cannot swing a new item to 0 or 100. Empty history scores 50.
- Interval `iv`: `late` is the days past `due` (0 if on time). `✓` gives `round((max(1, iv) + min(late, max(1, iv)) / 2) * (1.3 + 0.7 * score / 100))` with the new score, at least `iv + 1`, at most 60. A late right answer earns extra credit, and a strong item grows faster than a shaky one. `~` gives `max(1, round(iv * 0.8))`, `✗` gives 1. `due = today + iv`.
- Display only: the page shows `score / (1 + days_since_last / (9 * max(1, iv)))`, a forgetting curve that gives about 90% of the score on the due day and less when overdue. It is never stored.
- New item: `h ""`, `n 0`, `score 50`, `iv 0`, `due` today.
- Mastered: score 85 or more, `n` 5 or more, last three `✓`. Move to `archive/<collection>-<id>`.
- `ah` is the article history for nouns. `e` appends one tag per `✗`, last 12 kept. Tags: gender, case, word order, preposition, conjugation, vocab, spelling, other.

## What the page writes

The page grades its own rounds and writes the same fields. Flashcards are self-graded (`✓`, `~`, `✗`). The other exercises grade automatically:

| Exercise | Result |
|---|---|
| Multiple choice | right = `~` (recognition only), wrong = `✗` |
| Type it | exact = `✓`, small typo = `~`, otherwise `✗`. ä/ö/ü/ß may be typed as ae/oe/ue/ss |
| Articles and plural | article and plural right = `✓`, article right but plural off = `~`, article wrong = `✗` |
| Listening | typed from audio, graded like Type it |

Each finished round adds a `sessions` document with `by: "page"` and `focus` such as `Type it · Weakest`.

## Exam estimate

Defaults follow the official Goethe-Zertifikat A2 rules (goethe.de): Lesen, Hören and Schreiben are 25 points each (20 measure points x 1.25), Sprechen is 25, total 100. The exam is passed with at least 60 in total, at least 45 written and at least 15 oral. The estimate converts each part's running average to those points and checks all three lines. Set `meta/plan.weights = {written, oral, pass}` for other exams.

Schreiben and Sprechen are scored with letters A to E per criterion, as on the official forms: Schreiben `fn` (communicative functions met), `reg` (register), `spec` (range) and `mast` (accuracy); Sprechen `task`, `spec`, `mast` and `pron`. Letters map to fractions (A 1, B 0.7, C 0.4, D 0.1, E 0 for task criteria; A 1, B 0.75, C 0.5, D 0.25, E 0 for language criteria). An E on `fn` zeroes the Schreiben task, as in the official rules. The letters follow the published model-set forms; the point weights between criteria are approximate. Formulas are in `meta/exam`.

## Recipes

Start, lookup (any word the learner asks about becomes a new word), pending words (complete words added with `todo: "details"` and fix typos, never invent history) and end-of-session write are in `data/meta/guide.json`. Fix-the-sentence drills and pacing are in `data/meta/exam.json`.
