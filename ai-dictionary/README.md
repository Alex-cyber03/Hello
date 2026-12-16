# AI Dictionary

A small dictionary of AI and machine-learning terms, written in plain English for someone learning the field — including the security side. It is a static site: HTML, CSS, and vanilla JavaScript. There is no build step, no server, and no API key.

Open `index.html` in a browser. That is enough, because the terms are loaded with a script tag. From this folder you can also run:

```bash
python3 -m http.server 8765 --bind 127.0.0.1
```

Then visit `http://127.0.0.1:8765/`.

The page has a live search box, category chips, links between related terms, and a **Random term** button. Search matches the term name, common aliases (so "quantization" finds "quantisation"), and, once you have typed at least three characters, the definitions and examples too.

## Add a term

All of the content lives in [`terms.js`](terms.js). Duplicate an existing object, add it to the `TERMS` array, and refresh the browser.

```js
{
  id: "checkpoint",
  term: "Checkpoint",
  category: "Training",
  definition: "A saved snapshot of a model's weights, taken at a moment during or after training.",
  explanation: "Two or three sentences in plain English. Say what it is, what people confuse it with, and why it matters.",
  example: "A concrete situation, written as something a student might actually do or see.",
  related: ["model-weights", "pre-training"],
  aliases: ["model checkpoint"]
}
```

Fields:

| Field | Required | What to put there |
| --- | --- | --- |
| `id` | yes | Unique, lowercase, hyphens only. Related links use this, not the display name. |
| `term` | yes | The heading on the card. |
| `category` | yes | One of the names in `CATEGORY_ORDER`. |
| `definition` | yes | One sentence. It stays visible when the card is closed. |
| `explanation` | yes | A short plain-English explanation. A few sentences is enough. |
| `example` | yes | One concrete example. |
| `related` | no | A list of other term `id`s. Broken ids are shown as missing and warned in the browser console. |
| `aliases` | no | Extra words search should match: abbreviations, US spellings, informal names. |

`CATEGORY_ORDER` controls the chip order and the order of groups on the page. Terms appear in the order they are listed inside each category. To introduce a new category, add its name to `CATEGORY_ORDER` and use that exact string on the term. A category that is only on a term still appears, at the end.

Write new entries in UK English (`quantisation`, `behaviour`, `learnt`). Put the American spelling in `aliases` when people will search for it.

Keep definitions accurate and modest. If a method only *usually* works a certain way, say so. This is a learning dictionary, not a paper and not a set of instructions for attacking systems.
