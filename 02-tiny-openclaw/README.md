# Episode 2: How OpenClaw Works (Tiny Version)

Episode 1's agent plus the four things that make an assistant feel alive:

1. **Memory:** plain markdown files (`workspace/SOUL.md`, `MEMORY.md`, `memory/<date>.md`) loaded into every prompt, plus a `remember` tool
2. **Skills:** markdown how-tos in `workspace/skills/`; the model sees the list and reads one when it needs it
3. **Channel:** a tiny web chat with an outbox, and a queue so only one turn runs at a time
4. **Heartbeat:** a `schedule` tool and a 10-second timer that wakes the agent for due jobs

```bash
node claw.ts            # then open http://localhost:3000 (PORT=3077 to change it)
```

Try: "I live in Dallas", "What's the weather where I live?", "Remind me in 1 minute to stretch". Then restart it and ask where you live.

This is a learning toy inspired by [OpenClaw](https://docs.openclaw.ai), not OpenClaw's real code.
