export function conventionsMdTemplate(): string {
  return `# Conventions

Project-wide coding conventions and standards.

## Code Style
- Follow existing patterns in the codebase for naming and structure
- Use consistent formatting (enforced by linter/formatter if configured)

## Testing
- Write tests for new functionality
- Run the test suite before committing changes

## Git
- Write clear, descriptive commit messages
- Keep commits focused on a single change
`;
}

export function architectureMdTemplate(): string {
  return `# Architecture

High-level system design and module boundaries.

## Overview
Document the overall system architecture here as you learn about it.

## Key Modules
List the major modules/packages and their responsibilities.

## Data Flow
Describe how data flows through the system — entry points, processing, storage.
`;
}

import type { ProjectInfo } from '../../util/detect.js';

export function stackMdTemplate(info?: ProjectInfo): string {
  const languages = info?.languages?.length
    ? info.languages.map((l) => `- ${l}`).join('\n')
    : 'Document languages and their versions as discovered.';

  const frameworks = info?.frameworks?.length
    ? info.frameworks.map((f) => `- ${f}`).join('\n')
    : 'Document frameworks and their versions as discovered.';

  const tools = info?.tools?.length
    ? info.tools.map((t) => `- ${t}`).join('\n')
    : 'Document development tools (build systems, linters, test runners, etc.).';

  return `# Stack

Languages, frameworks, tools, and versions.

## Languages
${languages}

## Frameworks
${frameworks}

## Tools
${tools}
`;
}
