# Run Qwen 4 locally on a Mac

Commands from the video **How to Run Qwen 4 Locally on a Mac (Free, Step by Step)**.
Free, no account, no API key. Everything runs on your Mac.

Tested on: Mac mini M4 Pro, 48 GB, macOS 26.5, Ollama `__OLLAMA_VERSION__`, `qwen4` digest `__DIGEST__` (`__DATE__`).

## 1. Check your Mac
- Apple chip (M1 or newer). Apple menu → About This Mac.
- Memory: `qwen4` is a 36 GB download. I tested it on 48 GB. I have not tested it on less.
- Disk: check free space first.

```
sysctl -n machdep.cpu.brand_string
sysctl -n hw.memsize
df -h /System/Volumes/Data
```

### Less memory? Smaller Qwen models (sizes from ollama.com, 2026-12-09)
| Model | Download | Command |
|---|---|---|
| Qwen 4 (35B-A3B, one size) | 36–37 GB | `ollama pull qwen4` |
| Qwen 3.8 (27B) | 18 GB | `ollama pull qwen3.8` |
| Qwen 3.5 (default tag = 9B) | 6.6–7.6 GB | `ollama pull qwen3.5` |

Every step below is the same. Only the model name changes.

## 2. Install Ollama
Download it from <https://ollama.com/download> (macOS, Sonoma 14 or newer).

## 3. Check the version
```
ollama --version
```
Qwen 4 needs Ollama **0.40.21 or newer**. If yours is older, update it.

## 4. Download and run Qwen 4
```
ollama pull qwen4
ollama list
ollama run qwen4
```
Type a message at `>>>`. Leave with `/bye`.

## 5. Speed and memory
```
ollama run qwen4 --verbose     # "eval rate" = tokens per second
ollama ps                      # size in memory, and 100% GPU (a CPU/GPU split means it did not fit)
sysctl vm.swapusage
```

## 6. Use it from code
Ollama runs a local server on port 11434.

curl ([`chat.sh`](chat.sh)):
```
curl http://localhost:11434/api/chat -d '{
  "model": "qwen4",
  "messages": [{"role": "user", "content": "Give me three names for a coffee shop."}],
  "stream": false
}'
```

Python, standard library only, 12 lines ([`ask.py`](ask.py)):
```
python3 ask.py
```

## 7. Errors
| Problem | Fix |
|---|---|
| The pull says your Ollama is too old | Update Ollama, then `ollama pull qwen4` again |
| Answers are very slow | `ollama ps`: if it is not 100% GPU, or swap keeps growing, close apps or use a smaller model |
| No space left | `df -h`, then remove models you do not use: `ollama rm <name>` |

These are learning notes, not production code. License: [MIT](../LICENSE)
