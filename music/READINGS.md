# The readings

People read the forty-eight commands. The recordings are from LibriVox, in the public domain, free
to use and change (https://librivox.org/pages/public-domain/). The text is the King James Version.

| Gospel | Reader | Recording |
| --- | --- | --- |
| Matthew, 44 commands | Michael Packard | https://archive.org/details/matthew_kjv_mp_librivox |
| Luke, 31, 37 and 47 | Fr. Richard Zeile | https://archive.org/details/bible_kjv_nt_03_luke_0812_librivox |
| John, 44 | Simon Wainwright | https://archive.org/details/biblent04_john_kjv_librivox |

`cuts.json` holds where each verse starts and ends in its chapter, and the second every word begins.
`commands.py` sets each one over the app's pad. Nothing a reader says is altered.

Where a reader departs from the page, the screen keeps the King James wording:

- 19: he says "but strait is the gate" where the page has "Because"
- 34: he says "shall be chief" where the page has "will"
- 35: he says "a house of prayer" where the page has "the"

In 12 he skips the "thou" in "But thou, when thou prayest", so that reading starts at "when".
