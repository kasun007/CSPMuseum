# Real portraits and book covers

The site shows the labelled stand-in bust until a real image is added **with a credit, a licence and the page it was cleared from**. Images are never fetched or generated automatically (CLAUDE.md).

## How to add images

1. Put each file in this folder, named by its key: `kant.jpg`, `critique-of-pure-reason.jpg` (.jpg, .png or .webp).
2. Add an entry to `media.json`:

```json
{
  "portraits": {
    "kant": { "src": "kant.jpg", "credit": "Painter, year, collection", "licence": "Public domain", "source": "https://commons.wikimedia.org/wiki/File:..." }
  },
  "books": {
    "critique-of-pure-reason": { "src": "critique-of-pure-reason.jpg", "credit": "Title page of the first edition, 1781", "licence": "Public domain", "source": "https://commons.wikimedia.org/wiki/File:..." }
  }
}
```

3. Run `pnpm portraits --check` to validate, then `pnpm portraits` to upload. Entries without a credit, licence or source page are refused.
4. The portrait appears in the hall frame (in black and white, per the CSP photography rule), the "Now viewing" card shows its credit and licence, and the study page and gallery use it too.

You can also upload one image at a time in the CMS (`/admin` → Media, then set the philosopher's Portrait).

## Rules

- Only public-domain images, or images CSP has written permission to use. Record the **file page** (e.g. `commons.wikimedia.org/wiki/File:…`), not just the image URL, and check the licence on that page.
- Ancient and medieval thinkers: a classical bust, coin, manuscript image or later painting — say so in the credit.
- Living thinkers (Badiou, Meillassoux, Harman, Žižek, Butler): only a photo the person or photographer has licensed to CSP.
- Book covers: first-edition title pages for older works (public domain); publisher's permission for modern editions. CSP's own covers can be used as supplied.
- No AI-generated portrait may be presented as authentic.

## Portraits (41)

| Hall | Philosopher | Key | Find a public-domain image | Note |
| --- | --- | --- | --- | --- |
| 1 | Thales | `thales` | [search Commons](https://commons.wikimedia.org/w/index.php?search=Thales+portrait) | Classical bust, coin, manuscript or later painting |
| 1 | Socrates | `socrates` | [search Commons](https://commons.wikimedia.org/w/index.php?search=Socrates+portrait) | Classical bust, coin, manuscript or later painting |
| 1 | Plato | `plato` | [search Commons](https://commons.wikimedia.org/w/index.php?search=Plato+portrait) | Classical bust, coin, manuscript or later painting |
| 1 | Aristotle | `aristotle` | [search Commons](https://commons.wikimedia.org/w/index.php?search=Aristotle+portrait) | Classical bust, coin, manuscript or later painting |
| 1 | Heraclitus | `heraclitus` | [search Commons](https://commons.wikimedia.org/w/index.php?search=Heraclitus+portrait) | Classical bust, coin, manuscript or later painting |
| 1 | Parmenides | `parmenides` | [search Commons](https://commons.wikimedia.org/w/index.php?search=Parmenides+portrait) | Classical bust, coin, manuscript or later painting |
| 1 | Epicurus | `epicurus` | [search Commons](https://commons.wikimedia.org/w/index.php?search=Epicurus+portrait) | Classical bust, coin, manuscript or later painting |
| 2 | Augustine of Hippo | `augustine` | [search Commons](https://commons.wikimedia.org/w/index.php?search=Augustine+of+Hippo+portrait) | Classical bust, coin, manuscript or later painting |
| 2 | Avicenna | `avicenna` | [search Commons](https://commons.wikimedia.org/w/index.php?search=Avicenna+portrait) | Classical bust, coin, manuscript or later painting |
| 2 | Al-Ghazali | `ghazali` | [search Commons](https://commons.wikimedia.org/w/index.php?search=Al-Ghazali+portrait) | Classical bust, coin, manuscript or later painting |
| 2 | Averroes | `averroes` | [search Commons](https://commons.wikimedia.org/w/index.php?search=Averroes+portrait) | Classical bust, coin, manuscript or later painting |
| 2 | Thomas Aquinas | `aquinas` | [search Commons](https://commons.wikimedia.org/w/index.php?search=Thomas+Aquinas+portrait) | Classical bust, coin, manuscript or later painting |
| 3 | Niccolò Machiavelli | `machiavelli` | [search Commons](https://commons.wikimedia.org/w/index.php?search=Niccol%C3%B2+Machiavelli+portrait) |  |
| 3 | Francis Bacon | `bacon` | [search Commons](https://commons.wikimedia.org/w/index.php?search=Francis+Bacon+portrait) |  |
| 3 | René Descartes | `descartes` | [search Commons](https://commons.wikimedia.org/w/index.php?search=Ren%C3%A9+Descartes+portrait) |  |
| 3 | Baruch Spinoza | `spinoza` | [search Commons](https://commons.wikimedia.org/w/index.php?search=Baruch+Spinoza+portrait) |  |
| 3 | John Locke | `locke` | [search Commons](https://commons.wikimedia.org/w/index.php?search=John+Locke+portrait) |  |
| 3 | David Hume | `hume` | [search Commons](https://commons.wikimedia.org/w/index.php?search=David+Hume+portrait) |  |
| 3 | Immanuel Kant | `kant` | [search Commons](https://commons.wikimedia.org/w/index.php?search=Immanuel+Kant+portrait) |  |
| 4 | Georg Wilhelm Friedrich Hegel | `hegel` | [search Commons](https://commons.wikimedia.org/w/index.php?search=Georg+Wilhelm+Friedrich+Hegel+portrait) |  |
| 4 | Arthur Schopenhauer | `schopenhauer` | [search Commons](https://commons.wikimedia.org/w/index.php?search=Arthur+Schopenhauer+portrait) |  |
| 4 | Søren Kierkegaard | `kierkegaard` | [search Commons](https://commons.wikimedia.org/w/index.php?search=S%C3%B8ren+Kierkegaard+portrait) |  |
| 4 | Karl Marx | `marx` | [search Commons](https://commons.wikimedia.org/w/index.php?search=Karl+Marx+portrait) |  |
| 4 | Friedrich Nietzsche | `nietzsche` | [search Commons](https://commons.wikimedia.org/w/index.php?search=Friedrich+Nietzsche+portrait) |  |
| 4 | John Stuart Mill | `mill` | [search Commons](https://commons.wikimedia.org/w/index.php?search=John+Stuart+Mill+portrait) |  |
| 5 | Edmund Husserl | `husserl` | [search Commons](https://commons.wikimedia.org/w/index.php?search=Edmund+Husserl+portrait) |  |
| 5 | Martin Heidegger | `heidegger` | [search Commons](https://commons.wikimedia.org/w/index.php?search=Martin+Heidegger+portrait) |  |
| 5 | Jean-Paul Sartre | `sartre` | [search Commons](https://commons.wikimedia.org/w/index.php?search=Jean-Paul+Sartre+portrait) |  |
| 5 | Simone de Beauvoir | `beauvoir` | [search Commons](https://commons.wikimedia.org/w/index.php?search=Simone+de+Beauvoir+portrait) |  |
| 5 | Albert Camus | `camus` | [search Commons](https://commons.wikimedia.org/w/index.php?search=Albert+Camus+portrait) |  |
| 6 | Ferdinand de Saussure | `saussure` | [search Commons](https://commons.wikimedia.org/w/index.php?search=Ferdinand+de+Saussure+portrait) |  |
| 6 | Claude Lévi-Strauss | `levi-strauss` | [search Commons](https://commons.wikimedia.org/w/index.php?search=Claude+L%C3%A9vi-Strauss+portrait) |  |
| 6 | Michel Foucault | `foucault` | [search Commons](https://commons.wikimedia.org/w/index.php?search=Michel+Foucault+portrait) |  |
| 6 | Jacques Derrida | `derrida` | [search Commons](https://commons.wikimedia.org/w/index.php?search=Jacques+Derrida+portrait) |  |
| 6 | Gilles Deleuze | `deleuze` | [search Commons](https://commons.wikimedia.org/w/index.php?search=Gilles+Deleuze+portrait) |  |
| 6 | Jacques Lacan | `lacan` | [search Commons](https://commons.wikimedia.org/w/index.php?search=Jacques+Lacan+portrait) |  |
| 7 | Alain Badiou | `badiou` | [search Commons](https://commons.wikimedia.org/w/index.php?search=Alain+Badiou+portrait) | Living: only a photo licensed to CSP |
| 7 | Quentin Meillassoux | `meillassoux` | [search Commons](https://commons.wikimedia.org/w/index.php?search=Quentin+Meillassoux+portrait) | Living: only a photo licensed to CSP |
| 7 | Graham Harman | `harman` | [search Commons](https://commons.wikimedia.org/w/index.php?search=Graham+Harman+portrait) | Living: only a photo licensed to CSP |
| 7 | Slavoj Žižek | `zizek` | [search Commons](https://commons.wikimedia.org/w/index.php?search=Slavoj+%C5%BDi%C5%BEek+portrait) | Living: only a photo licensed to CSP |
| 7 | Judith Butler | `butler` | [search Commons](https://commons.wikimedia.org/w/index.php?search=Judith+Butler+portrait) | Living: only a photo licensed to CSP |

## Books in the display cases (12)

| Hall | Book | Key | Now |
| --- | --- | --- | --- |
| 1 | Plato, *Republic* | `republic` | Typographic stand-in |
| 1 | Aristotle, *Metaphysics* | `metaphysics` | Typographic stand-in |
| 2 | Thomas Aquinas, *Summa Theologiae* | `summa-theologiae` | Typographic stand-in |
| 3 | René Descartes, *Meditations on First Philosophy* | `meditations` | Typographic stand-in |
| 3 | Immanuel Kant, *Critique of Pure Reason* | `critique-of-pure-reason` | Typographic stand-in |
| 4 | Georg Wilhelm Friedrich Hegel, *Phenomenology of Spirit* | `phenomenology-of-spirit` | Typographic stand-in |
| 4 | Karl Marx, *Capital, Vol. 1* | `capital` | Typographic stand-in |
| 4 | Friedrich Nietzsche, *Thus Spoke Zarathustra* | `zarathustra` | Typographic stand-in |
| 5 | Martin Heidegger, *Being and Time* | `being-and-time` | Typographic stand-in |
| 5 | Jean-Paul Sartre, *Being and Nothingness* | `being-and-nothingness` | Typographic stand-in |
| 6 | Jacques Derrida, *Of Grammatology* | `of-grammatology` | Typographic stand-in |
| 7 | Quentin Meillassoux, *After Finitude* | `after-finitude` | CSP edition cover in place |

## Pending entries

An image supplied before its source is known can be added with `"pending": true`. Its `source` then holds a provenance note (e.g. "Supplied by the site owner on 2026-11-26; source page to be recorded") instead of a URL, and its credit and licence must say "to be confirmed". Visitors see that wording. Replace it with the real source page, credit and licence before launch, and remove `pending`.
