# Real portraits and book covers

The walkthrough shows a labelled stand-in until a real image is added. Images are never fetched automatically: each one needs a credit and a licence recorded by CSP.

## How to add an image

1. Put the file in `portraits/` (philosophers) or `covers/` (books), e.g. `portraits/kant.jpg`.
2. Add an entry to `media.json` with the key from the tables below:

```json
{
  "portraits": {
    "kant": {"src": "portraits/kant.jpg", "credit": "Painter, year, collection", "licence": "Public domain", "source": "https://commons.wikimedia.org/wiki/File:..."}
  },
  "books": {
    "critique": {"src": "covers/critique-1781.jpg", "credit": "Title page of the first edition, 1781", "licence": "Public domain", "source": "https://commons.wikimedia.org/wiki/File:..."}
  }
}
```

3. Reload the page. The portrait appears in its frame (in black and white, per the CSP photography rule) and the card shows the credit and licence in place of the stand-in label.

## Rules

- Only public-domain images or images CSP has permission to use. Record the source page, not just the image URL.
- Ancient and medieval thinkers: use a classical bust, coin, manuscript image or later painting, and say so in the credit.
- Living thinkers (Badiou, Meillassoux, Harman, Žižek, Butler): only a photo the person or the photographer has licensed to CSP.
- Book covers: for older works, the first-edition title page (public domain); for modern editions, the publisher's permission. CSP's own covers can be used as supplied.

## Portraits

The links open a Commons search, not a chosen file: check each result's licence on its file page before using it.

| Hall | Philosopher | Key | Find a public-domain image |
| --- | --- | --- | --- |
| 1 | Thales | `thales` | [search Wikimedia Commons](https://commons.wikimedia.org/w/index.php?search=Thales+portrait) |
| 1 | Socrates | `socrates` | [search Wikimedia Commons](https://commons.wikimedia.org/w/index.php?search=Socrates+portrait) |
| 1 | Plato | `plato` | [search Wikimedia Commons](https://commons.wikimedia.org/w/index.php?search=Plato+portrait) |
| 1 | Aristotle | `aristotle` | [search Wikimedia Commons](https://commons.wikimedia.org/w/index.php?search=Aristotle+portrait) |
| 1 | Heraclitus | `heraclitus` | [search Wikimedia Commons](https://commons.wikimedia.org/w/index.php?search=Heraclitus+portrait) |
| 1 | Parmenides | `parmenides` | [search Wikimedia Commons](https://commons.wikimedia.org/w/index.php?search=Parmenides+portrait) |
| 1 | Epicurus | `epicurus` | [search Wikimedia Commons](https://commons.wikimedia.org/w/index.php?search=Epicurus+portrait) |
| 2 | Augustine of Hippo | `augustine` | [search Wikimedia Commons](https://commons.wikimedia.org/w/index.php?search=Augustine+of+Hippo+portrait) |
| 2 | Avicenna | `avicenna` | [search Wikimedia Commons](https://commons.wikimedia.org/w/index.php?search=Avicenna+portrait) |
| 2 | Al-Ghazali | `ghazali` | [search Wikimedia Commons](https://commons.wikimedia.org/w/index.php?search=Al-Ghazali+portrait) |
| 2 | Averroes | `averroes` | [search Wikimedia Commons](https://commons.wikimedia.org/w/index.php?search=Averroes+portrait) |
| 2 | Thomas Aquinas | `aquinas` | [search Wikimedia Commons](https://commons.wikimedia.org/w/index.php?search=Thomas+Aquinas+portrait) |
| 3 | Niccolò Machiavelli | `machiavelli` | [search Wikimedia Commons](https://commons.wikimedia.org/w/index.php?search=Niccol%C3%B2+Machiavelli+portrait) |
| 3 | Francis Bacon | `bacon` | [search Wikimedia Commons](https://commons.wikimedia.org/w/index.php?search=Francis+Bacon+portrait) |
| 3 | René Descartes | `descartes` | [search Wikimedia Commons](https://commons.wikimedia.org/w/index.php?search=Ren%C3%A9+Descartes+portrait) |
| 3 | Baruch Spinoza | `spinoza` | [search Wikimedia Commons](https://commons.wikimedia.org/w/index.php?search=Baruch+Spinoza+portrait) |
| 3 | John Locke | `locke` | [search Wikimedia Commons](https://commons.wikimedia.org/w/index.php?search=John+Locke+portrait) |
| 3 | David Hume | `hume` | [search Wikimedia Commons](https://commons.wikimedia.org/w/index.php?search=David+Hume+portrait) |
| 3 | Immanuel Kant | `kant` | [search Wikimedia Commons](https://commons.wikimedia.org/w/index.php?search=Immanuel+Kant+portrait) |
| 4 | Georg Wilhelm Friedrich Hegel | `hegel` | [search Wikimedia Commons](https://commons.wikimedia.org/w/index.php?search=Georg+Wilhelm+Friedrich+Hegel+portrait) |
| 4 | Arthur Schopenhauer | `schopenhauer` | [search Wikimedia Commons](https://commons.wikimedia.org/w/index.php?search=Arthur+Schopenhauer+portrait) |
| 4 | Søren Kierkegaard | `kierkegaard` | [search Wikimedia Commons](https://commons.wikimedia.org/w/index.php?search=S%C3%B8ren+Kierkegaard+portrait) |
| 4 | Karl Marx | `marx` | [search Wikimedia Commons](https://commons.wikimedia.org/w/index.php?search=Karl+Marx+portrait) |
| 4 | Friedrich Nietzsche | `nietzsche` | [search Wikimedia Commons](https://commons.wikimedia.org/w/index.php?search=Friedrich+Nietzsche+portrait) |
| 4 | John Stuart Mill | `mill` | [search Wikimedia Commons](https://commons.wikimedia.org/w/index.php?search=John+Stuart+Mill+portrait) |
| 5 | Edmund Husserl | `husserl` | [search Wikimedia Commons](https://commons.wikimedia.org/w/index.php?search=Edmund+Husserl+portrait) |
| 5 | Martin Heidegger | `heidegger` | [search Wikimedia Commons](https://commons.wikimedia.org/w/index.php?search=Martin+Heidegger+portrait) |
| 5 | Jean-Paul Sartre | `sartre` | [search Wikimedia Commons](https://commons.wikimedia.org/w/index.php?search=Jean-Paul+Sartre+portrait) |
| 5 | Simone de Beauvoir | `beauvoir` | [search Wikimedia Commons](https://commons.wikimedia.org/w/index.php?search=Simone+de+Beauvoir+portrait) |
| 5 | Albert Camus | `camus` | [search Wikimedia Commons](https://commons.wikimedia.org/w/index.php?search=Albert+Camus+portrait) |
| 6 | Saussure | `saussure` | [search Wikimedia Commons](https://commons.wikimedia.org/w/index.php?search=Saussure+portrait) |
| 6 | Lévi-Strauss | `lévi-strauss` | [search Wikimedia Commons](https://commons.wikimedia.org/w/index.php?search=L%C3%A9vi-Strauss+portrait) |
| 6 | Michel Foucault | `foucault` | [search Wikimedia Commons](https://commons.wikimedia.org/w/index.php?search=Michel+Foucault+portrait) |
| 6 | Jacques Derrida | `derrida` | [search Wikimedia Commons](https://commons.wikimedia.org/w/index.php?search=Jacques+Derrida+portrait) |
| 6 | Gilles Deleuze | `deleuze` | [search Wikimedia Commons](https://commons.wikimedia.org/w/index.php?search=Gilles+Deleuze+portrait) |
| 6 | Jacques Lacan | `lacan` | [search Wikimedia Commons](https://commons.wikimedia.org/w/index.php?search=Jacques+Lacan+portrait) |
| 7 | Badiou | `badiou` | [search Wikimedia Commons](https://commons.wikimedia.org/w/index.php?search=Badiou+portrait) |
| 7 | Meillassoux | `meillassoux` | [search Wikimedia Commons](https://commons.wikimedia.org/w/index.php?search=Meillassoux+portrait) |
| 7 | Harman | `harman` | [search Wikimedia Commons](https://commons.wikimedia.org/w/index.php?search=Harman+portrait) |
| 7 | Slavoj Žižek | `zizek` | [search Wikimedia Commons](https://commons.wikimedia.org/w/index.php?search=Slavoj+%C5%BDi%C5%BEek+portrait) |
| 7 | Judith Butler | `butler` | [search Wikimedia Commons](https://commons.wikimedia.org/w/index.php?search=Judith+Butler+portrait) |

## Books in the display cases

| Hall | Book | Key | Current cover |
| --- | --- | --- | --- |
| 1 | Plato, *Republic* (c. 375 BCE) | `republic` | Typographic stand-in |
| 1 | Aristotle, *Metaphysics* (4th century BCE) | `metaphysics` | Typographic stand-in |
| 2 | Thomas Aquinas, *Summa Theologiae* (1265–1274) | `summa` | Typographic stand-in |
| 3 | René Descartes, *Meditations on First Philosophy* (1641) | `meditations` | Typographic stand-in |
| 3 | Immanuel Kant, *Critique of Pure Reason* (1781) | `critique` | Typographic stand-in |
| 4 | G. W. F. Hegel, *Phenomenology of Spirit* (1807) | `phenomenology` | Typographic stand-in |
| 4 | Karl Marx, *Capital, Volume I* (1867) | `capital` | Typographic stand-in |
| 4 | Friedrich Nietzsche, *Thus Spoke Zarathustra* (1883–1885) | `zarathustra` | Typographic stand-in |
| 5 | Martin Heidegger, *Being and Time* (1927) | `being-time` | Typographic stand-in |
| 5 | Jean-Paul Sartre, *Being and Nothingness* (1943) | `being-nothingness` | Typographic stand-in |
| 6 | Jacques Derrida, *Of Grammatology* (1967) | `grammatology` | Typographic stand-in |
| 7 | Quentin Meillassoux, *After Finitude* (2006) | `after-finitude` | Real: CSP's Sinhala edition |
