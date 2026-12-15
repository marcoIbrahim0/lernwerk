# Lernwerk data spec (v5)

The contract between the page, the learner and any AI tutor. The agent-facing text is split into three small documents in `data/meta/` that you load into the database as `meta/guide`, `meta/ref` and `meta/exam`. A tutor reads **`meta/guide` and `meta/plan` only** (about 700 tokens plus the plan) and opens the other two when it needs them.

| Document | Size | Read when |
|---|---|---|
| `meta/guide` | ~700 tokens | every session: start, lookup, pending and end recipes, scoring formulas, rules |
| `meta/plan` | small | every session: target, exam date, focus, teaching style, last summary, skill scores |
| `meta/ref` | ~400 tokens | creating or editing a document type you are unsure about |
| `meta/exam` | ~400 tokens | scored exam tasks, mistakes drills, pacing |

## Token budget rules for agents

- Query only what is due, with a `limit` (words 8, grammar 4, pending words 10). Never list a whole collection.
- Read `meta/ref` and `meta/exam` only when needed.
- Write once per session: one `db_write` batch of 50 operations or fewer.
- Keep `last.sum` and `last.next` under 200 characters. They are what the next chat reads first.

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
- Score: `round(100 * (sum(i * r_i) + 1) / (sum(i) + 2))`, `i = 1..len(h)`. Empty history scores 50.
- Interval `iv`: `✓` gives `min(60, max(1, iv) * 2)`, `~` gives `max(1, iv)`, `✗` gives 1. `due = today + iv`.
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

Defaults follow the Goethe-Zertifikat A2 layout (100 points: 75 written, 25 oral, pass at 60, source goethe.de). The equal split of the written parts is an approximation. Set `meta/plan.weights = {written, oral, pass}` for other exams. Formulas are in `meta/exam`.

## Recipes

Start, lookup (any word the learner asks about becomes a new word), pending words (complete words added with `todo: "details"` and fix typos, never invent history) and end-of-session write are in `data/meta/guide.json`. Fix-the-sentence drills and pacing are in `data/meta/exam.json`.
