<p align="center"><img src="assets/logo.svg" alt="Lernwerk" width="360"></p>

<p align="center">A German study tracker that your AI tutor can read and write.<br>Five practice exercises, spaced repetition, error tracking and an exam estimate in one small page. Works at any level.</p>

<p align="center"><img src="assets/screenshots/practice-home.png" alt="Practice tab with exercise, focus and size filters" width="560"></p>

## What it does

- **Practice.** Five exercises: flashcards, multiple choice, type it, articles and plural, and listening. Choose what to practice with focus filters (due, weakest, new, mistakes, not seen lately, random) and a round size. Everything is graded and scheduled with spaced repetition.
- **Words.** Every word with a score ring, its recent history, error tags and next review date. Filter them by type (noun, verb, adjective and so on) and by gender, and add your own words with the form at the top. A switch decides how: fill in everything yourself, or save just the German word and let your tutor complete the meaning, type, article and plural (and fix typos) the next time it opens your list. When you ask your tutor what a word means, it adds the word for you. A new word starts with no history, a score of 50 and is due today.
- **Skills.** Your exam details (name, level, date, test center, registration deadline, weights, notes) that you can edit in the page, plus weak grammar topics, speaking topics, phrase counts, scored exercises per exam part and an exam estimate.
- **Cards that follow the tab.** The four summary cards change with the tab: due and weak spots on Practice, vocabulary stats on Words, exam readiness on Skills, streak and accuracy on Progress.
- **Progress.** Mistake patterns, article accuracy, session accuracy and a CSV export.
- **Built for an AI tutor.** All data lives in plain documents with a written [spec](docs/SPEC.md). A tutor chat reads what is due, drills it in conversation, and writes the results back in one batch. The page and the chat always show the same state.

| Words | Skills | Progress |
|---|---|---|
| <img src="assets/screenshots/words.png" width="260"> | <img src="assets/screenshots/skills.png" width="260"> | <img src="assets/screenshots/progress.png" width="260"> |

| Multiple choice | Type it | Articles and plural | Listening |
|---|---|---|---|
| <img src="assets/screenshots/exercise-choice.png" width="190"> | <img src="assets/screenshots/exercise-type.png" width="190"> | <img src="assets/screenshots/exercise-article.png" width="190"> | <img src="assets/screenshots/exercise-listen.png" width="190"> |

## Get started

### Option 1: try the demo (2 minutes, no account)

1. Download or clone this repository: `git clone https://github.com/marcoIbrahim0/lernwerk.git`
2. Open `demo/index.html` in your browser.
3. Practice, add words and filter them. Progress is saved in that browser only. The Reset button at the bottom clears it.

To host the demo, open the repository on GitHub, go to **Settings > Pages**, choose **Deploy from a branch**, pick `main` and `/ (root)`, then open `https://marcoIbrahim0.github.io/lernwerk/demo/`.

### Option 2: use it with Claude (data shared with your tutor chat)

`app/index.html` is the same page for a Claude artifact. It stores data in the artifact's database, so any Claude chat that can use your artifact tools can read and write the same words from any device.

1. In a Claude chat, ask: "Publish `app/index.html` from this repo as an artifact with the db, downloads and tts capabilities." Attach the file or paste its contents.
2. Ask Claude to load `data/meta/guide.json`, `data/meta/ref.json` and `data/meta/exam.json` into the documents `meta/guide`, `meta/ref` and `meta/exam`, and `data/seed.json` into the collections. Replace the sample words with your own, or add them in the page.
3. Open the artifact, go to **Skills > Add exam details** and enter your exam (or tell the tutor and it fills in `meta/plan` for you).
4. Start a tutoring chat and say: "Read meta/guide and meta/plan, then drill what is due." When you finish, say "Fertig" and the tutor saves everything in one write.
5. Practice on your phone in the page, and let the tutor complete any word you added with only the German word (turn off the "I'll enter the details myself" switch when adding).

## Built to be cheap for agents

A tutor needs about 700 tokens of instructions (`meta/guide`) plus `meta/plan` to run a session. Field lists and exam rules live in two separate small documents that are opened only when needed. The start recipe queries only what is due, with limits, and the end recipe is one batched write. See [docs/SPEC.md](docs/SPEC.md).

## How scoring works

Each answer is stored as a symbol: `✓` correct, `~` correct with a hint, `✗` wrong. The last six answers make the score, with newer answers weighing more:

```
score = round(100 * (sum(i * r_i) + 1) / (sum(i) + 2))     i = 1..6, oldest first
```

The review interval doubles after `✓` (up to 60 days), stays after `~` and resets to one day after `✗`. An item with a score of at least 85, five tries and three correct answers in a row counts as mastered. The full rules are in [docs/SPEC.md](docs/SPEC.md).

The exam estimate averages your scored exercises per part. Its default weights follow the Goethe-Zertifikat A2 layout (75 written, 25 oral, pass at 60). The equal split across the written parts is an approximation, and other exams differ, so change `weights` in `meta/plan` to match yours. It is a rough guide, not an official result.

## Repository layout

```
app/index.html        the page for a Claude artifact
demo/index.html       generated standalone build (localStorage)
demo/adapter.js       browser-storage stand-in for the artifact runtime
data/seed.json        sample starter data (generic grammar and phrases)
data/meta/            compact agent documents: guide (read every session), ref, exam
docs/SPEC.md          the data contract, with the token budget rules
scripts/build_demo.py rebuilds demo/index.html from app/ plus the adapter
assets/               logo, social preview, screenshots
```

To rebuild the demo after editing `app/index.html`:

```
python3 scripts/build_demo.py
```

## License

MIT. See [LICENSE](LICENSE).
