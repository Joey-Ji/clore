export function extractionGuidelineTemplate(): string {
  return `# Extraction Guidelines

When running \`/clore-extract\`, extract learnings following these rules.
Extraction is triggered by the agent (proactively or on user request), not by a hook.

## What to Extract
- Architectural decisions made during the session
- Bug root causes and their fixes
- Discovered patterns, conventions, or idioms in the codebase
- Gotchas, pitfalls, or non-obvious behaviors
- Tool configurations or workflow discoveries
- API behaviors, edge cases, or undocumented behaviors
- Performance insights or optimization decisions

## What to Skip
- Routine file edits with no novel insight
- Trivial tool outputs (file listings, grep results)
- Exploratory dead-ends that taught nothing
- Information already captured in existing memory files
- Temporary debugging steps

## Format
Each learning should be:
- One clear sentence with enough context to be useful in a future session
- Tagged with a date: \`[YYYY-MM-DD]\`
- Written directly to the appropriate layer file (no staging)

Example:
\`\`\`
[2025-01-15] The JWT refresh token rotation uses a sliding window of 7 days, not a fixed expiry.
[2025-01-15] Always run \`pnpm typecheck\` before committing — the CI will reject type errors.
\`\`\`

## Where to Save
- Classify and write directly to the appropriate layer:
  - Project-level truths → \`memory/project/\` (conventions.md, architecture.md, stack.md)
  - Domain-specific knowledge → \`memory/domains/{domain}.md\`
  - Task-specific learnings → \`memory/tasks/{task}.md\`
- Max 15 learnings per extraction — focus on "future me would want to know this"
- Update \`memory/index.md\` if the new learnings change the summary

## Decision Criteria
Ask: "If I started a new session tomorrow working on this project, would this information save me time or prevent a mistake?" If yes, extract it.
`;
}

export function consolidationGuidelineTemplate(): string {
  return `# Consolidation Guidelines

When running \`/clore-consolidate\`, follow these steps:

## Process
1. **Read** all existing files in \`memory/project/\`, \`memory/domains/\`, \`memory/tasks/\`
2. **Deduplicate**: Remove learnings captured in multiple places
3. **Merge**: Combine related learnings into coherent entries within the target file
4. **Resolve contradictions**: If a new learning contradicts an old one, verify against the codebase — code is always the source of truth
5. **Promote**: If a task-specific learning is universally relevant, promote it to \`project/\` or \`domains/\`
6. **Archive**: Move completed task files to \`memory/archive/\`
7. **Regenerate**: Update \`memory/index.md\` with a concise summary across all layers (max 100 lines)

## File Organization
- Each file in \`project/\` covers one broad topic: conventions, architecture, stack
- Each file in \`domains/\` covers one code domain: auth, api, frontend, database, etc.
- Each file in \`tasks/\` covers one active task or feature
- Keep each file under 200 lines. Split if it grows beyond that.
- Use clear headings and bullet points for scannability

## Index Regeneration
The index (\`memory/index.md\`) should contain:
- One-line summary per project-level topic
- One-line summary per domain with key facts
- List of active tasks with their status
- Total should stay under 100 lines

## Codebase Verification
When consolidating, verify claims against the actual codebase:
- If a memory entry references a file/function, check that it still exists
- If a convention is stated, check if the code actually follows it
- Remove or update entries that are no longer accurate
`;
}

export function memoryManagementGuidelineTemplate(): string {
  return `# Memory Management Guidelines

Ongoing memory hygiene rules for the AI agent.

## During Sessions
- When reading a memory file, mentally check if its claims still match the codebase
- If working on code that contradicts stored memory, update the memory immediately
- When you discover something worth remembering, use \`/clore-remember\` to save it
- When entering unfamiliar territory, use \`/clore-recall\` to check for prior context

## Skill Workflow
Use Clore skills proactively:
1. **Start of work**: \`/clore-recall\` to load relevant context
2. **During work**: \`/clore-remember\` for discoveries and decisions
3. **Significant progress**: \`/clore-extract\` to capture session learnings
4. **Pausing or handoff**: \`/clore-snapshot\` to save task state
5. **Periodic maintenance**: \`/clore-consolidate\` to organize memories
6. **Health check**: \`/clore-status\` to review system state

## After Task Completion
- Review task-specific learnings (\`memory/tasks/\`) for promotion:
  - Universal truths → promote to \`memory/project/\`
  - Domain knowledge → promote to \`memory/domains/\`
  - Ephemeral details → leave for archival
- Mark the task file as completed (add \`[COMPLETED]\` header)

## During Consolidation
- Prune entries that reference deleted code, removed features, or outdated patterns
- Merge entries that evolved over time into a single current-state description
- Remove duplicate information across files
- Ensure no single file exceeds 200 lines

## Budget Limits
- \`.clore/clore.md\`: 200 lines max
- \`.clore/memory/index.md\`: 100 lines max
- Individual memory files: 200 lines max
- Max learnings per extraction: 15

## Memory Freshness
- Entries older than 30 days without validation should be flagged for review
- When contradictions are found between memory and code, code is always the source of truth
- During consolidation, prefer recent learnings over older ones when they conflict

## File Lifecycle
1. **Created**: New file in appropriate layer
2. **Active**: Regularly read and updated during sessions
3. **Stale**: Not accessed or validated for 30+ days
4. **Archived**: Moved to \`memory/archive/\` when no longer relevant
5. **Deleted**: Permanently removed if completely outdated
`;
}
