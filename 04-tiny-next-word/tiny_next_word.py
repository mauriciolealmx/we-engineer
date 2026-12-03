"""Tiny next-word model, trained live on CPU with plain numpy.

Words -> embeddings (a map spot per word) -> one hidden layer of knobs -> a score per
vocabulary word -> softmax %. Trained with plain gradient descent (backprop by hand).
Usage: python3 tiny_next_word.py [outdir]
"""
import json, sys, os
import numpy as np
np.seterr(all="ignore")  # silence spurious Accelerate matmul warnings (numpy 2 on macOS)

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

CTX = int(os.environ.get("CTX", 5))  # how many previous words the model sees
D = 8            # numbers per word ("map coordinates")
H = 24           # hidden knobs per layer
sents = [s.split() for s in CORPUS]
vocab = ["<s>"] + sorted({w for s in sents for w in s} | {"banana"})  # banana: a word it never sees as a target
V = len(vocab); ix = {w: i for i, w in enumerate(vocab)}

X, Y = [], []
for s in sents:
    toks = ["<s>"] * CTX + s
    for t in range(CTX, len(toks)):
        X.append([ix[w] for w in toks[t - CTX:t]]); Y.append(ix[toks[t]])
X = np.array(X); Y = np.array(Y)

E = rng.normal(0, 1.0, (V, D))
W1 = rng.normal(0, 1 / np.sqrt(CTX * D), (CTX * D, H)); b1 = np.zeros(H)
W2 = rng.normal(0, 1 / np.sqrt(H), (H, V)); b2 = np.zeros(V)
P = [E, W1, b1, W2, b2]
n_params = sum(p.size for p in P)

def forward(xb):
    e = E[xb].reshape(len(xb), -1)
    h = np.tanh(e @ W1 + b1)
    z = h @ W2 + b2
    z = z - z.max(1, keepdims=True)
    p = np.exp(z); p /= p.sum(1, keepdims=True)
    return e, h, p

PROMPTS = ["the cat sat on the", "the dog sat on the", "the bird sang in the", "the cat ate the", "i like the"]
def guesses(prompt, k=5):
    toks = (["<s>"] * CTX + prompt.split())[-CTX:]
    _, _, p = forward(np.array([[ix[w] for w in toks]]))
    o = np.argsort(-p[0])[:k]
    extra = [w for w in ("banana", "mat") if ix[w] not in o]
    return [[vocab[i], round(float(p[0, i]) * 100, 1)] for i in o] + [[w, round(float(p[0, ix[w]]) * 100, 1)] for w in extra]

def pca2(M):
    C = M - M.mean(0); _, _, vt = np.linalg.svd(C, full_matrices=False)
    xy = C @ vt[:2].T; return (xy / np.abs(xy).max()).round(3).tolist()

SNAP = [0, 10, 100, 1000, 3000]
LR = 0.5; STEPS = 3000
log = {"vocab": vocab, "n_params": int(n_params), "shapes": {"E": [V, D], "W1": [CTX * D, H], "W2": [H, V]},
       "ctx": CTX, "n_examples": int(len(X)), "lr": LR, "loss": [], "snap": {}}
watch = [(0, 0), (3, 5), (10, 2)]  # a few individual knobs in W1 to follow
log["knob_trace"] = {f"W1[{i},{j}]": [] for i, j in watch}
for step in range(STEPS + 1):
    e, h, p = forward(X)
    loss = float(-np.log(p[np.arange(len(Y)), Y]).mean())
    log["loss"].append(round(loss, 4))
    for (i, j) in watch: log["knob_trace"][f"W1[{i},{j}]"].append(round(float(W1[i, j]), 4))
    if step in SNAP:
        log["snap"][str(step)] = {"loss": round(loss, 4), "guesses": {q: guesses(q) for q in PROMPTS},
                                  "map": pca2(E), "outmap": pca2(W2.T.copy()), "W1_sample": W1[:8, :8].round(3).tolist(),
                                  "W2_sample": W2[:8, :12].round(3).tolist()}
        print(f"step {step:5d} loss {loss:.3f}  'the cat sat on the' -> {guesses(PROMPTS[0], 3)}")
    if step == STEPS: break
    # backprop
    n = len(Y); dz = p.copy(); dz[np.arange(n), Y] -= 1; dz /= n
    dW2 = h.T @ dz; db2 = dz.sum(0)
    dh = dz @ W2.T * (1 - h ** 2)
    dW1 = e.T @ dh; db1 = dh.sum(0)
    de = (dh @ W1.T).reshape(n, CTX, D)
    dE = np.zeros_like(E); np.add.at(dE, X, de)
    for prm, g in zip(P, [dE, dW1, db1, dW2, db2]): prm -= LR * g

print("params", n_params, "vocab", V, "examples", len(X))
json.dump(log, open(os.path.join(OUT, "run.json"), "w"))
np.savez(os.path.join(OUT, "weights_final.npz"), E=E, W1=W1, b1=b1, W2=W2, b2=b2)
