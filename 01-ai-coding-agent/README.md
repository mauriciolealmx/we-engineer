# Episode 1: Build Your Own AI Coding Agent

A model, three tools, and a loop, in about 60 lines of TypeScript.

```bash
cd demo
npm test                                   # 4 failing tests
node ../agent.ts "fix the failing tests"   # the agent finds and fixes the bug
npm test                                   # 4 passing
```

To retry, restore the bug in `demo/login.js` (`return saved = password;`).

- `agent.ts`: the agent (tools → menu → model call → loop)
- `demo/`: a tiny project with one bug
