# 04 — Tiny next-word model

The smallest "AI that guesses the next word" I could build: 39 words, a few nursery-rhyme sentences,
2,271 knobs (weights). Plain numpy, no framework, trains in about half a second on a laptop CPU.

```
pip install numpy
python3 tiny_next_word.py out/          # 5-word window (default)
CTX=3 python3 tiny_next_word.py out3/   # 3-word window: can't tell "cat sat on the" from "dog sat on the"
```

What you get (CTX=5, seed 7):

| step | loss | "the cat sat on the" → top guess |
|-----:|-----:|-----------------------|
| 0 | 3.92 | "." 6.9% (mat 4.4%) |
| 10 | 1.86 | mat 20.9% |
| 100 | 0.67 | mat 72.8% |
| 1000 | 0.47 | mat 99.3% |
| 3000 | 0.46 | mat 99.8% |

`out/run.json` logs the loss curve, top guesses for 5 prompts at each snapshot, a 2D map of the word vectors,
and a few knob values over time; `out/weights_final.npz` holds every final weight.

How it works: each word gets 8 numbers (its spot on a map) → the last 5 words' numbers (40) go through
24 hidden "faders" (tanh) → a score for each of the 39 words → softmax into percentages. Training = for every
example, compare with the real next word and nudge each knob a tiny bit in the direction that makes it more
likely (backprop + gradient descent, written out by hand in ~10 lines).
