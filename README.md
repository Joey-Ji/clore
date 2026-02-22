<p align="center">
<img src="assets/clore-icon.png" alt="Clore" width="120">
</p>

<p align="center">
<strong>clore</strong><br/>
<em>Persistent memory framework for Claude Code</em>
</p>

<p align="center">
<a href="https://www.npmjs.com/package/clore"><img src="https://img.shields.io/npm/v/clore.svg?style=flat-square&color=blue" alt="npm version" /></a>
<a href="https://github.com/Joey-Ji/clore/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-green.svg?style=flat-square" alt="license" /></a>
</p>

<p align="center">
<a href="#quick-start">Quick Start</a> •
<a href="#why-clore">Why Clore</a> •
<a href="#commands">Commands</a> •
<a href="#skills">Skills</a> •
<a href="#how-it-works">How It Works</a> •
<a href="#project-structure">Project Structure</a>
</p>

---

## Why Clore?

AI coding agents forget everything between sessions. You end up re-explaining your project conventions, architecture decisions, and debugging context every time.

Clore fixes this. It gives Claude Code a structured, persistent memory that automatically loads at session start and grows smarter over time.

| Feature | What it does |
| --- | --- |
| **Auto-Injection** | Project context and memory index are injected into every session automatically |
| **Layered Memory** | Organized into project, domain, task, and archive layers — not one giant file |
| **Skills** | Six built-in slash commands for reading, writing, and organizing memory |
| **Budget Enforcement** | Line budgets keep context lean so it never bloats your conversation window |
| **Self-Healing** | `clore doctor` diagnoses issues and tells you exactly how to fix them |

## Quick Start

```bash
# Install globally
npm install -g clore

# Initialize in your project
cd your-project
clore init

# Start Claude Code — Clore activates automatically
```

That's it. Clore registers a SessionStart hook that injects your project context and memory into every Claude Code session.

## Commands

| Command | Description |
|---------|-------------|
| `clore init` | Scaffold `.clore/` directory and merge hooks into `.claude/settings.json` |
| `clore status` | Dashboard showing line budgets, file counts, and memory health |
| `clore inspect` | Preview exactly what context would be injected next session |
| `clore doctor` | Diagnose common issues and suggest fixes |

## Skills

Skills are slash commands available inside Claude Code sessions:

| Skill | Description |
|-------|-------------|
| `/clore-recall` | Search all memory layers for relevant context |
| `/clore-remember` | Save a discovery or decision to memory |
| `/clore-extract` | Extract session learnings to memory layers |
| `/clore-consolidate` | Organize and deduplicate memories |
| `/clore-snapshot` | Create a task snapshot for session handoff |
| `/clore-status` | Display memory system health dashboard |

## How It Works

1. **`clore init`** scaffolds a `.clore/` directory with your project context and memory structure, then registers a SessionStart hook in `.claude/settings.json`.
2. **At session start**, the hook injects `clore.md` (project context) and `memory/index.md` (memory summary) into the conversation, plus skill availability hints.
3. **During a session**, skills like `/clore-remember` and `/clore-recall` let the agent read and write structured memory.
4. **At session end**, `/clore-extract` captures what was learned for future sessions.

Memory is organized into layers so context stays relevant and compact:

- **Project** — stable truths (conventions, architecture, stack)
- **Domains** — domain-specific knowledge (one file per domain)
- **Tasks** — active task learnings and snapshots
- **Archive** — completed and processed memories

## Project Structure

After running `clore init`, your project gets:

```
.clore/
├── clore.md              # Project context (always injected)
├── config.yaml           # Budget and behavior settings
├── guidelines/           # Guidelines for memory operations
└── memory/
    ├── index.md          # Memory summary (always injected)
    ├── project/          # Stable project truths
    ├── domains/          # Domain-specific knowledge
    ├── tasks/            # Active task context
    └── archive/          # Completed memories

.claude/
├── hooks/
│   └── clore-session-start.sh   # SessionStart hook script
├── rules/clore/                 # Memory and skill conventions
└── skills/clore-*/              # Skill definitions
```

## License

[MIT](LICENSE)
