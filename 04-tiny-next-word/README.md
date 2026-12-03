# 04 — Tiny next-word model: every word votes

The smallest "AI that guesses the next word" I could build, where you can see every single knob.
38 words, a few simple sentences, 7,220 knobs. Plain numpy, no framework, trains in under a second on a laptop CPU.

```
pip install numpy
python3 tiny_next_word.py out/          # looks at the last 5 words (default)
CTX=3 python3 tiny_next_word.py out3/   # only 3 words: can't tell "the cat sat on the" from "the dog sat on the"
```

## How it works
- **Every word votes.** Each of the last 5 words, in its spot, has one knob per possible next word: its vote.
  `"cat"` votes **+4.25** for *mat* and **−1.24** for *log*; `"on"` votes about +2.3 for both.
- **Add up the votes** → one score per word → softmax turns the scores into percentages.
- **Knobs:** 5 spots × 38 words × 38 possible next words = **7,220**.
- **Training:** guess, compare with the real next word, then nudge every knob that voted a tiny bit:
  up for the right word, down for the wrong ones (gradient descent). 3,000 rounds over 155 examples.

## What you get (CTX=5, seed 7)

| round | "the cat sat on the" → |
|-----:|------------------------|
| 0 | "." 4.5% (random knobs) |
| 10 | mat 6.2% |
| 100 | mat 65.3% |
| 1000 | mat 95.6% |
| 3000 | mat 98.6% |

Swap one word: "the dog sat on the" → log 97.9%, "the frog sat on the" → rock 95.1%.
With `CTX=3` both cat and dog get mat 42.7% / log 28.4%: the model only sees "sat on the".

`out/run.json` logs the loss curve, the top guesses and the individual votes at each snapshot,
and the "cat → mat" knob over time.

Real models mix the words through many layers (and use attention to pick which words matter),
but the last step is the same: a score for every possible next word → percentages → one word.
