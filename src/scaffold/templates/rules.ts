export function memoryConventionsRuleTemplate(): string {
  return `---
description: How Claude should interact with the Clore memory system
globs: "**/*"
---

# Clore Memory Conventions

You have access to a persistent memory system in \`.clore/\`. Use it actively and proactively.

## At Session Start
- Your project context from \`.clore/clore.md\` has been injected automatically
- The memory index from \`.clore/memory/index.md\` gives you a summary of all stored knowledge
- If you need deeper information, use \`/clore-recall\` to search memory

## Memory Workflow

Follow this pattern in every session where you do substantial work:

1. **Start**: Run \`/clore-recall\` to check if past sessions have relevant context for your task. This takes seconds and can save significant exploration time.
2. **During**: When you figure out something non-obvious — a gotcha, a convention, why something is built a certain way, a bug root cause — run \`/clore-remember\` to save it. A future session shouldn't have to rediscover what you already learned.
3. **End**: Before giving your final response, run \`/clore-extract\` to capture the key insights from this session. If you made decisions, solved problems, or learned how parts of the codebase work, those are worth preserving.

You don't need to use memory skills for trivial tasks (fixing a typo, answering a quick question). But for any task where you explored the codebase or made decisions, follow the pattern above.

### Other skills (use when relevant)
- \`/clore-snapshot\` — save task state when the context is getting large or you're pausing work
- \`/clore-consolidate\` — organize memories when files are getting large or disorganized
- \`/clore-status\` — check memory system health

## During Work
- If you encounter information that contradicts stored memory, update the memory — code is always the source of truth
- When working in a specific domain, check \`.clore/memory/domains/\` for relevant context

## Memory Layers
- \`memory/project/\` — stable project truths (conventions, architecture, stack)
- \`memory/domains/\` — domain-specific knowledge (one file per domain)
- \`memory/tasks/\` — active task learnings and snapshots (one file per task)
- \`memory/archive/\` — completed/processed memories

## Guidelines
- Detailed guidelines live in \`.clore/guidelines/\`:
  - \`extraction.md\` — how to extract session learnings
  - \`consolidation.md\` — how to organize memories across layers
  - \`memory-management.md\` — ongoing memory hygiene

## Budget Rules
- \`.clore/clore.md\` must stay under 200 lines
- \`.clore/memory/index.md\` must stay under 100 lines
- Individual memory files should stay under 200 lines
`;
}

export function skillConventionsRuleTemplate(): string {
  return `---
description: Conventions for Clore skills — core vs custom, subagent delegation
globs: "**/*"
---

# Clore Skill Conventions

## Core Skills
The following skills are part of the Clore system and should not be modified or removed:
- \`/clore-recall\` — search memory for relevant information
- \`/clore-remember\` — save a discovery or decision to memory
- \`/clore-consolidate\` — organize and deduplicate memories
- \`/clore-extract\` — extract session learnings to memory layers
- \`/clore-snapshot\` — create task snapshot for session continuity
- \`/clore-status\` — display memory system health dashboard

## Subagent Delegation Pattern
Most Clore skills should be executed via the **Task tool** to avoid polluting the main conversation context:

\`\`\`
Use the Task tool with:
  subagent_type: "general-purpose" (for write operations: remember, consolidate, extract, snapshot)
  subagent_type: "Explore" (for read-only searches: recall)
\`\`\`

**Exception**: \`/clore-status\` is lightweight (just reading files and counting lines) — run it inline without a subagent.

This keeps the main conversation focused on the user's task while memory operations happen in the background.

## Creating Custom Skills
Projects may define their own skills in \`.claude/skills/\`. When creating project-specific skills:
- Do NOT use the \`clore-\` prefix — that's reserved for core Clore skills
- Place them in \`.claude/skills/{skill-name}/SKILL.md\`
- Follow the standard YAML frontmatter format (name, description, user_invocable)
- Custom skills can reference Clore memory (e.g., read from \`.clore/memory/\`) but should not modify Clore's core structure

## Skill Immutability
Core skills (prefixed with \`clore-\`) are managed by the Clore system. Do not:
- Rename or delete core skill directories
- Modify core skill SKILL.md files (they will be overwritten on \`clore init --force\`)
- Create new skills with the \`clore-\` prefix
`;
}
