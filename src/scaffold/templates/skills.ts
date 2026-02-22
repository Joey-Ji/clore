export function recallSkillTemplate(): string {
  return `---
name: clore-recall
description: Search all Clore memory layers for specific information
user_invocable: true
---

# /clore-recall

Search the Clore memory system for relevant information.

## When to Use
- Entering unfamiliar territory in the codebase
- Before making architectural decisions — check if prior decisions exist
- When you suspect something was learned in a previous session
- User asks about project conventions, patterns, or past decisions

## Instructions

**Delegate this work to a subagent using the Task tool** (subagent_type: "Explore") to avoid polluting the main conversation context.

The subagent should:
1. Parse the query to understand what information is needed
2. Read \`.clore/memory/index.md\` for a quick overview
3. Search across all memory layers in .clore/memory/:
   - \`project/\` — project-wide conventions, architecture, stack
   - \`domains/\` — domain-specific knowledge (auth, api, frontend, etc.)
   - \`tasks/\` — active task/feature learnings and snapshots
   - \`archive/\` — completed task memories
4. Use Grep to search for keywords across all .clore/memory/ files
5. Read the most relevant files fully for context
6. Return findings organized by layer, most relevant first

## Output Format
Present findings organized by layer, with the most relevant information first.
If nothing is found, say so clearly and suggest using \`/clore-remember\` to save the information.
`;
}

export function rememberSkillTemplate(): string {
  return `---
name: clore-remember
description: Save a discovery or decision to the appropriate Clore memory layer
user_invocable: true
---

# /clore-remember

Save a learning, convention, decision, or discovery to Clore memory.

## When to Use
- Discovered a non-obvious convention, gotcha, or pattern
- Made an architectural decision worth preserving
- Found a bug root cause that could recur
- Learned something about the build, deploy, or test process

## Instructions

**Delegate this work to a subagent using the Task tool** (subagent_type: "general-purpose") to avoid polluting the main conversation context.

The subagent should:
1. Parse what the user wants to remember
2. Classify it into the appropriate layer:
   - **project/** — universal truths (conventions, build process, testing rules)
   - **domains/** — domain-specific knowledge (auth, api, database, frontend, etc.)
   - **tasks/** — current task or feature-specific learnings
3. Determine the target file:
   - For \`project/\`: use \`conventions.md\`, \`architecture.md\`, or \`stack.md\`
   - For \`domains/\`: use or create a file named after the domain (e.g., \`auth.md\`, \`api.md\`)
   - For \`tasks/\`: use or create a file named after the task (e.g., \`auth-refactor.md\`)
4. Read the target file if it exists
5. Add the new entry, avoiding duplicates
6. Tag with today's date: \`[YYYY-MM-DD]\`
7. Keep each memory file under 200 lines

## Format
Add entries as bullet points under appropriate headings:
\`\`\`markdown
## Conventions
- [2025-01-15] Always use vitest, not jest, for testing
- [2025-01-15] Run \`pnpm typecheck\` before committing
\`\`\`

## After Saving
- Confirm what was saved and where
- If memory/index.md should be updated to reflect this, update it
`;
}

export function consolidateSkillTemplate(): string {
  return `---
name: clore-consolidate
description: Organize and deduplicate memories across all layers
user_invocable: true
---

# /clore-consolidate

Organize memories across the structured memory layers. Deduplicate, promote, and archive.

## When to Use
- Memory files are getting large or disorganized
- Task files are completed and need archival
- Periodic maintenance (every few sessions)

## Instructions

**Delegate this work to a subagent using the Task tool** (subagent_type: "general-purpose") to avoid polluting the main conversation context.

The subagent should follow .clore/guidelines/consolidation.md exactly:

1. **Read** all existing files in \`memory/project/\`, \`memory/domains/\`, \`memory/tasks/\`
2. **Deduplicate** — remove entries captured in multiple places
3. **Merge** related learnings into coherent entries within target files
4. **Resolve contradictions** — newer information wins, verify against codebase
5. **Promote** task-specific learnings that are universally relevant to \`project/\` or \`domains/\`
6. **Archive** completed task files → \`memory/archive/\`
7. **Regenerate** \`memory/index.md\` (max 100 lines)
8. **Enforce budgets**: clore.md ≤ 200 lines, index.md ≤ 100 lines, each memory file ≤ 200 lines

## Important
- Read .clore/guidelines/consolidation.md before starting
- Keep each memory file under 200 lines
- The index must stay under 100 lines
- Archive completed tasks, don't delete them
`;
}

export function extractSkillTemplate(): string {
  return `---
name: clore-extract
description: Review the current session and extract learnings to memory layers
user_invocable: true
---

# /clore-extract

Review the current conversation session and extract valuable learnings directly into the appropriate memory layers.

## When to Use
- Significant learnings or decisions were made during this session
- Before ending a long session
- After resolving a complex bug or making architectural decisions
- Agent should auto-invoke when substantial discoveries are made

## Instructions

**Delegate this work to a subagent using the Task tool** (subagent_type: "general-purpose") to avoid polluting the main conversation context. The subagent has access to the current conversation context.

The subagent should:
1. Review the conversation for extractable learnings (see .clore/guidelines/extraction.md)
2. Classify each learning directly into the appropriate layer:
   - **project/** — universal truths (conventions, build process, testing rules)
   - **domains/** — domain-specific knowledge (auth, api, database, frontend, etc.)
   - **tasks/** — current task or feature-specific learnings
3. Read the target files to check for duplicates
4. Write learnings directly to the appropriate files — NO staging in raw/
5. Tag entries with today's date: \`[YYYY-MM-DD]\`
6. Update \`memory/index.md\` if the new learnings change the summary
7. Max 15 learnings per extraction — focus on "future me would want to know this"

## Decision Criteria
Ask: "If I started a new session tomorrow working on this project, would this information save me time or prevent a mistake?" If yes, extract it.

## What to Extract
- Architectural decisions made during the session
- Bug root causes and their fixes
- Discovered patterns, conventions, or idioms
- Gotchas, pitfalls, or non-obvious behaviors
- Tool configurations or workflow discoveries

## What to Skip
- Routine file edits with no novel insight
- Trivial tool outputs
- Exploratory dead-ends that taught nothing
- Information already captured in existing memory files
`;
}

export function snapshotSkillTemplate(): string {
  return `---
name: clore-snapshot
description: Create a task snapshot for session continuity and handoff
user_invocable: true
---

# /clore-snapshot

Create a detailed task memory file capturing the current state of work for session continuity or handoff.

## When to Use
- Context window is getting large and work needs to continue
- Handing off work to a fresh session
- Pausing a task that will be resumed later
- Creating a persistent record of task progress
- Agent should auto-invoke when context is getting large

## Instructions

**Delegate this work to a subagent using the Task tool** (subagent_type: "general-purpose") to avoid polluting the main conversation context. The subagent has access to the current conversation context.

The subagent should:
1. Determine a short, descriptive task name (kebab-case, e.g., \`auth-refactor\`, \`api-migration\`)
2. Review the conversation for task state
3. Create a snapshot file at \`.clore/memory/tasks/{task-name}.md\`
4. Use the structured format below
5. Update \`memory/index.md\` to reference the active task

## Snapshot Format
\`\`\`markdown
# Task: {Task Name}
**Status**: in-progress | paused | blocked
**Created**: YYYY-MM-DD
**Last Updated**: YYYY-MM-DD

## Objective
Brief description of what we're trying to accomplish.

## Progress
- [x] Completed step 1
- [x] Completed step 2
- [ ] Remaining step 3
- [ ] Remaining step 4

## Decisions Made
- Decision 1: chose X over Y because Z
- Decision 2: ...

## Current State
What's the current state of the code / implementation right now.

## Next Steps
1. Immediate next action
2. Following action
3. ...

## Blockers
- Any blocking issues or open questions

## Key Files
- \`path/to/file1.ts\` — description of relevance
- \`path/to/file2.ts\` — description of relevance
\`\`\`

## Resuming from a Snapshot
The next session can find this snapshot via:
- \`/clore-recall {task-name}\` — searches memory for the task
- Direct file reference: \`.clore/memory/tasks/{task-name}.md\`
- The memory index (\`index.md\`) lists active tasks
`;
}

export function statusSkillTemplate(): string {
  return `---
name: clore-status
description: Display Clore memory system health dashboard
user_invocable: true
---

# /clore-status

Display a health dashboard of the Clore memory system.

## When to Use
- Checking memory system health during a session
- Before consolidation to understand current state
- Diagnosing memory issues

> **Tip**: For the live CLI dashboard, run \`clore status\` in your terminal. This skill provides an AI-computed view with issue detection.

## Instructions

This skill is lightweight — run it **inline** (no subagent needed). Read the following and compute a status report:

1. **Budget Usage**:
   - Count lines in \`.clore/clore.md\` (budget: 200)
   - Count lines in \`.clore/memory/index.md\` (budget: 100)
   - List any memory files exceeding 200 lines

2. **File Inventory**:
   - Count files in each layer: project/, domains/, tasks/, archive/
   - Note any empty layers

3. **Skill Status**:
   - Check that all 6 core skills exist in \`.claude/skills/\`:
     clore-recall, clore-remember, clore-consolidate, clore-extract, clore-snapshot, clore-status
   - Check that the SessionStart hook exists in \`.claude/hooks/\`

4. **Issues**:
   - Files over budget
   - Missing skills or hooks
   - Empty required layers (project/ should have files)

## Output Format
\`\`\`
Clore Health Dashboard
──────────────────────
Budgets:
  clore.md:    ██████░░░░░░░░░░░░░░ 45/200 lines
  index.md:    ████░░░░░░░░░░░░░░░░ 22/100 lines

Memory Layers:
  project    3 files
  domains    2 files
  tasks      1 file
  archive    0 files

Skills: 6/6 installed
Hook:   SessionStart ✓

Issues:
  ⚠ domains/auth.md is 185/200 lines (approaching budget)
  ✓ No critical issues
\`\`\`
`;
}
