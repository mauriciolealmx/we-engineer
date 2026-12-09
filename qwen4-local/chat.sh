curl http://localhost:11434/api/chat -d '{
  "model": "qwen4",
  "messages": [{"role": "user", "content": "Give me three names for a coffee shop."}],
  "stream": false
}'
