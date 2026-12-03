"""Tiny next-word model: every word votes for what comes next.

Each of the last CTX words, in its spot, has one knob per possible next word (its vote).
Add up the votes -> a score per word -> softmax turns scores into percentages.
Training: guess, compare with the real next word, nudge every knob a tiny bit (gradient descent).
Plain numpy, runs in under a second. Usage: python3 tiny_next_word.py [outdir]   (env CTX=3 to try a shorter window)
"""
import json, os, sys
import numpy as np

OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(os.path.abspath(__file__))
rng = np.random.default_rng(7)

# Copyright-free corpus, written for this video.
CORPUS = """
the cat sat on the mat .
the cat sat on the mat .
the cat sat on the mat .
the cat slept on the mat .
the dog sat on the log .
the dog sat on the log .
the dog slept on the log .
the bird sat on the tree .
the bird sang in the tree .
the cat ate the fish .
the dog ate the bone .
the bird ate the seed .
a cat is a small pet .
a dog is a big pet .
the sun is hot .
the moon is cold .
the cat ran to the door .
the dog ran to the park .
the fish swam in the lake .
the frog sat on the rock .
the frog jumped in the lake .
i like the cat .
i like the dog .
i like the sun .
""".strip().splitlines()

CTX = int(os.environ.get("CTX", 5))      # how many previous words the model sees
sents = [s.split() for s in CORPUS]
vocab = ["<s>"] + sorted({w for s in sents for w in s})   # <s> = "nothing here yet"
V = len(vocab); ix = {w: i for i, w in enumerate(vocab)}

# Training examples: (last CTX words) -> the real next word
X, Y = [], []
for s in sents:
    toks = ["<s>"] * CTX + s
    for t in range(CTX, len(toks)):
        X.append([ix[w] for w in toks[t - CTX:t]]); Y.append(ix[toks[t]])
X = np.array(X); Y = np.array(Y); n = len(Y)

# The knobs: K[spot, word, next_word] = how strongly `word`, sitting in `spot`, votes for `next_word`
K = rng.normal(0, 0.1, (CTX, V, V))

def predict(xb):
    scores = sum(K[s][xb[:, s]] for s in range(CTX))           # add up the votes
    scores = scores - scores.max(1, keepdims=True)
    p = np.exp(scores); return p / p.sum(1, keepdims=True)      # scores -> percentages (softmax)

def window(prompt):
    return (["<s>"] * CTX + prompt.split())[-CTX:]

def guesses(prompt, k=5):
    p = predict(np.array([[ix[w] for w in window(prompt)]]))[0]
    return [[vocab[i], round(float(p[i]) * 100, 1)] for i in np.argsort(-p)[:k]]

def votes(prompt, cands):
    w = window(prompt)
    p = predict(np.array([[ix[x] for x in w]]))[0]
    return {"words": w, "votes": {c: [round(float(K[s, ix[w[s]], ix[c]]), 2) for s in range(CTX)] for c in cands},
            "pct": {c: round(float(p[ix[c]]) * 100, 1) for c in cands}}

PROMPTS = ["the cat sat on the", "the dog sat on the", "the frog sat on the", "the cat ate the", "i like the"]
CANDS = ["mat", "log", "rock", "tree", "."]
SNAP = [0, 1, 2, 3, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 3000]
LR, STEPS = 1.0, 3000
log = {"vocab": vocab, "n_knobs": int(K.size), "ctx": CTX, "n_examples": n, "lr": LR, "loss": [], "snap": {},
       "trace": {"cat->mat": [], "cat->log": [], "dog->log": []}}
for step in range(STEPS + 1):
    p = predict(X)
    log["loss"].append(round(float(-np.log(p[np.arange(n), Y]).mean()), 4))
    if CTX >= 4:
        for name, (w, c) in {"cat->mat": ("cat", "mat"), "cat->log": ("cat", "log"), "dog->log": ("dog", "log")}.items():
            log["trace"][name].append(round(float(K[CTX - 4, ix[w], ix[c]]), 3))
    if step in SNAP:
        log["snap"][str(step)] = {"guesses": {q: guesses(q) for q in PROMPTS},
                                  "votes": {q: votes(q, CANDS) for q in PROMPTS[:3]}}
        if step in (0, 10, 100, 1000, 3000):
            print(f"step {step:5d} loss {log['loss'][-1]:.3f}  'the cat sat on the' -> {guesses(PROMPTS[0], 3)}")
    if step == STEPS: break
    # learn: push up the real next word, push down the wrong guesses, for every knob that voted
    d = p.copy(); d[np.arange(n), Y] -= 1; d /= n
    for s in range(CTX):
        g = np.zeros((V, V)); np.add.at(g, X[:, s], d); K[s] -= LR * g

print("knobs", K.size, "words", V, "examples", n)
for q in PROMPTS: print(f"{q!r:24} -> {guesses(q, 3)}")
json.dump(log, open(os.path.join(OUT, "run.json"), "w"))
