import json, urllib.request
req = urllib.request.Request(
    "http://localhost:11434/api/chat",
    data=json.dumps({
        "model": "qwen4",
        "messages": [{"role": "user", "content": "Give me three names for a coffee shop."}],
        "stream": False,
    }).encode(),
    headers={"Content-Type": "application/json"},
)
reply = json.load(urllib.request.urlopen(req))
print(reply["message"]["content"])
