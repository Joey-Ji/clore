import type { ProjectInfo } from '../../util/detect.js';

export function cloreMdTemplate(projectName: string, info: ProjectInfo): string {
  const stack = [...info.languages, ...info.frameworks].join(', ') || 'Not detected';
  const tools = info.tools.join(', ') || 'Not detected';

  return `# ${projectName}

## Project Identity
- **Stack**: ${stack}
- **Tools**: ${tools}
- **Description**: A brief description of what this project does and its purpose.

## Active Context
Current focus area or task. Update this as you switch between tasks.
- No active task

## Critical Conventions
Key rules that should always be followed in this project:
- Follow existing code patterns and naming conventions
- Write tests for new functionality
- Keep commits focused and well-described

## Quick Reference
Common commands and entry points for this project:
- **Entry point**: The main entry file for the application
- **Test command**: The command to run tests (e.g., \`npm test\`, \`pytest\`)
- **Build command**: The command to build the project (e.g., \`npm run build\`)
- **Lint command**: The command to lint code (e.g., \`npm run lint\`)

## Key Decisions
Important architectural or design decisions for this project:
- Document significant choices and their rationale here

---
*This file is always loaded at session start. Keep it under 200 lines.*
*Edit directly or use \`/clore-remember\` to add conventions.*
`;
}
