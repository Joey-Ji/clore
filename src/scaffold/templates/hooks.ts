export function sessionStartHookTemplate(cloreMdMaxLines: number, indexMdMaxLines: number): string {
  return `#!/usr/bin/env bash
# Clore SessionStart Hook
# Injects .clore/clore.md + memory/index.md into session context

# Never block a session start — catch all errors gracefully
clore_inject() {
  # Find project root (walk up for .clore/)
  local dir="$PWD"
  while [ "$dir" != "/" ]; do
    if [ -d "$dir/.clore" ]; then
      break
    fi
    dir="$(dirname "$dir")"
  done

  if [ "$dir" = "/" ]; then
    return 0
  fi

  local CLORE_ROOT="$dir"
  local CLORE_MD="$CLORE_ROOT/.clore/clore.md"
  local INDEX_MD="$CLORE_ROOT/.clore/memory/index.md"

  echo "--- CLORE CONTEXT START ---"
  echo ""

  # Inject clore.md (truncate at ${cloreMdMaxLines} lines)
  if [ -f "$CLORE_MD" ]; then
    echo "## Project Context (clore.md)"
    head -n ${cloreMdMaxLines} "$CLORE_MD"
    echo ""
  fi

  # Inject memory index (truncate at ${indexMdMaxLines} lines)
  if [ -f "$INDEX_MD" ]; then
    echo "## Memory Index"
    head -n ${indexMdMaxLines} "$INDEX_MD"
    echo ""
  fi

  echo "--- CLORE CONTEXT END ---"
  echo ""
  echo "Clore memory system is active. Available skills: /clore-recall, /clore-remember, /clore-consolidate, /clore-extract, /clore-snapshot, /clore-status"
  echo ""
  echo "Before starting work: run /clore-recall to check if past sessions already have context about what you're working on."
  echo "During work: when you figure out something non-obvious (a gotcha, a convention, why something is built a certain way), run /clore-remember to save it."
  echo "Before giving your final response: run /clore-extract to capture what you learned this session."
}

clore_inject || true
`;
}
