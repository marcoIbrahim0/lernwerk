<p align="center"><img src="assets/logo.svg" alt="Lernwerk" width="360"></p>

<p align="center"><b>A Claude skill that gives your German practice a memory. It keeps your words, grammar topics, phrases, mistakes and Goethe exam-part scores in a database, so each chat starts with what is due and ends by saving everything in one write, instead of starting from scratch. A small page lets you practice the same data on your own: five exercises, spaced repetition and an exam estimate. Works at any level.

<p align="center"><img src="assets/screenshots/practice-home.png" alt="Practice tab with exercise, focus and size filters" width="560"></p>

## Main use: the skill

Lernwerk is a skill first: [`skill/lernwerk-tutor`](skill/lernwerk-tutor/SKILL.md) tells Claude (or another model) how to run German practice against your own data. The data lives in plain database documents with a written [spec](docs/SPEC.md), and a chat with the skill is the main way to use it:

- It reads what is due and drills it in conversation: words, grammar, phrases, speaking topics and exam parts.
- It writes everything back in one batch: scores, review dates, mistakes and exam results, so the next chat knows exactly where you are.
- It adds every word you ask about, completes words you added with only the German word, and fixes typos.
- It opens with a short bullet briefing of what you will practice, then runs the mode you choose: translate, dialog (role-play a friend on WhatsApp), write (Goethe-style task), explain or voice.
- It follows a language ratio you can change at any time: `plan.style.lang.en` is the share of English in explanations (default 20). English leads automatically for new words and rules, when you are stuck, after a repeated mistake and for task rules. Say "more English" or "more German" to move it by 10.
- It waits through your pauses and restarts, and does not count a self-correction as a mistake.
- On the first run it asks where your course books are (for example Netzwerk neu or Arena), saves the answer in `plan.material`, and uses them for free practice in later chats.
- It practices with long, connected sentences first and switches to short ones only while the long ones are too hard.
- When a writing task comes with target words, it first drills their meanings until you know them, in at most 3 rounds (meaning, EN to DE, your own sentence), and only then starts the writing.
- It costs few tokens: about 1,300 tokens of instructions per session, and it queries only what is due.

## Extras for you

The page is the optional side of the project, for when you want to practice by yourself, on your phone or at a desk. It always shows the same state as the tutor chat.

- **Practice.** Five exercises: flashcards, multiple choice, type it, articles and plural, and listening. Choose what to practice with focus filters (due, weakest, new, mistakes, not seen lately, random) and a round size. Everything is graded and scheduled with spaced repetition.
- **Words.** Every word with a score ring, its recent history, error tags and next review date. Filter by type and gender, and add your own words. A switch decides how: fill in everything yourself, or save just the German word and let your tutor complete the meaning, type, article and plural the next time it opens your list.
- **Skills.** Your exam details (name, level, date, test center, registration deadline, weights, notes) that you can edit in the page, plus weak grammar topics, speaking topics, scored exercises per exam part and an exam estimate.
- **Progress.** Mistake patterns, article accuracy, session accuracy and a CSV export.
- **Cards that follow the tab.** The four summary cards change with the tab.

| Words | Skills | Progress |
|---|---|---|
| <img src="assets/screenshots/words.png" width="260"> | <img src="assets/screenshots/skills.png" width="260"> | <img src="assets/screenshots/progress.png" width="260"> |

| Multiple choice | Type it | Articles and plural | Listening |
|---|---|---|---|
| <img src="assets/screenshots/exercise-choice.png" width="190"> | <img src="assets/screenshots/exercise-type.png" width="190"> | <img src="assets/screenshots/exercise-article.png" width="190"> | <img src="assets/screenshots/exercise-listen.png" width="190"> |

## Get started

The skill is the main way to use Lernwerk. It tells your AI model how to run a session against your Lernwerk database. The page is optional.

1. **Install the skill.** In Claude, download [`skill/lernwerk-tutor.skill`](skill/lernwerk-tutor.skill) and add it under Settings > Capabilities > Skills. For other AI models, paste [`skill/lernwerk-tutor/SKILL.md`](skill/lernwerk-tutor/SKILL.md) into the system prompt or custom instructions.
2. **Create your database.** In a Claude chat, ask: "Publish `app/index.html` from this repo as an artifact with the db, downloads and tts capabilities." Then ask it to load `data/meta/guide.json`, `data/meta/ref.json` and `data/meta/exam.json` into the documents `meta/guide`, `meta/ref` and `meta/exam`, and `data/seed.json` into the collections. Replace the sample words with your own, or add them in the page.
3. **Tell it about your exam.** Say the exam, level and date in chat and the tutor fills in `meta/plan`, or enter them under **Skills > Your exam** in the page.
4. **Start a session.** Say: "Use the lernwerk-tutor skill and drill what is due." When you finish, say "Fertig" and the tutor saves everything in one write.
5. **Optional: practice on your own.** Open the artifact on your phone or desktop. Words you add there with only the German word are completed by your tutor the next time it opens your list (turn off the "I'll enter the details myself" switch when adding).

Other models need tools that can read, query and write the documents described in [docs/SPEC.md](docs/SPEC.md). The data is plain documents, so you can keep them in any store your agent can reach.

## Built to be cheap for agents

A tutor needs about 1,300 tokens of instructions (`meta/guide`) plus `meta/plan` to run a session. Field lists and exam rules live in two separate small documents that are opened only when needed. The start recipe queries only what is due, with limits, and the end recipe is one batched write. See [docs/SPEC.md](docs/SPEC.md).

## How scoring works

Each answer is stored as a symbol: `✓` correct, `~` correct with a hint, `✗` wrong. The last six answers make the score, with newer answers weighing more:

```
w_i = 1.5^(i-1)                                              i = 1..6, oldest first
score = round(100 * (sum(w_i * r_i) + 0.75) / (sum(w_i) + 1.5))
```

The 0.75 and 1.5 are a prior of one half, so a single answer cannot swing a new item to 0 or 100. After `✓` the review interval grows with the new score (a strong item grows faster) and a late right answer earns extra credit, up to 60 days. `~` shortens it a little and `✗` resets it to one day. The page also shows a forgetting curve, which is never stored. An item with a score of at least 85, five tries and three correct answers in a row counts as mastered. The full rules are in [docs/SPEC.md](docs/SPEC.md).

The exam estimate averages your scored exercises per part. Its default weights follow the Goethe-Zertifikat A2 layout (Lesen, Hören, Schreiben and Sprechen 25 points each, pass at 60 in total with at least 45 written and 15 oral). Schreiben and Sprechen are scored with letters A to E per criterion. Other exams differ, so change `weights` in `meta/plan` to match yours. It is a rough guide, not an official result.

## Repository layout

```
skill/                the lernwerk-tutor skill (SKILL.md and a zipped .skill for upload)
app/index.html        the optional practice page for a Claude artifact
demo/index.html       development build for tests and screenshots (not a user option)
demo/adapter.js       browser-storage stand-in for the artifact runtime
data/seed.json        sample starter data (generic grammar and phrases)
data/meta/            compact agent documents: guide (read every session), ref, exam
docs/SPEC.md          the data contract, with the token budget rules
scripts/build_demo.py rebuilds demo/index.html from app/ plus the adapter
assets/               logo, social preview, screenshots
```

To rebuild the development build after editing `app/index.html`:

```
python3 scripts/build_demo.py
```

## License

MIT. See [LICENSE](LICENSE).
