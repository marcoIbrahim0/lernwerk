#!/usr/bin/env python3
"""Build demo/index.html: app/index.html plus a localStorage adapter and sample data."""
import json, re, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
page = (root / "app/index.html").read_text(encoding="utf-8")
adapter = (root / "demo/adapter.js").read_text(encoding="utf-8")
seed = (root / "data/seed.json").read_text(encoding="utf-8")
seed = seed.replace("</", "<\\/")
inject = f"<script>window.__SEED__={seed};</script>\n<script>\n{adapter}\n</script>\n"
marker = "<script>\n(function(){"
assert page.count(marker) == 1
page = page.replace(marker, inject + marker)
page = page.replace("<title>Lernwerk</title>", "<title>Lernwerk demo</title>")
page = re.sub(r'<details class="note".*?</details>',
  '<details class="note" style="margin-top:24px"><summary>About this demo</summary><p>Your progress is saved in this browser only (localStorage). '
  'The Claude-chat sync described in the README needs the artifact version in <code>app/</code>.</p>'
  '<p><button class="btn" type="button" onclick="if(confirm(\'Delete all demo progress in this browser?\'))__lernwerkReset()">Reset demo data</button></p></details>',
  page, flags=re.S)
(root / "demo/index.html").write_text(page, encoding="utf-8")
print("wrote demo/index.html", len(page), "bytes")
