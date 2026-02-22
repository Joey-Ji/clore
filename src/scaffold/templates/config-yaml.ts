export function configYamlTemplate(): string {
  return `# Clore configuration
version: "2.0.0"

budgets:
  clore_md_max_lines: 200      # Max lines for always-loaded context
  index_md_max_lines: 100      # Max lines for memory index
  memory_file_max_lines: 200   # Max lines per memory file before splitting
  max_learnings_per_session: 15 # Max learnings extracted per session

layers:
  project: true    # Project-wide stable truths
  domains: true    # Domain-specific deep knowledge
  tasks: true      # Task/feature-specific learnings

skills:
  core:
    - clore-recall
    - clore-remember
    - clore-consolidate
    - clore-extract
    - clore-snapshot
    - clore-status
`;
}
