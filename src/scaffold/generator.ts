import { existsSync, mkdirSync, readFileSync, writeFileSync, chmodSync } from 'node:fs';
import { resolve, basename } from 'node:path';
import type { ProjectInfo } from '../util/detect.js';
import { readConfig } from '../util/config.js';
import { cloreMdTemplate } from './templates/clore-md.js';
import { configYamlTemplate } from './templates/config-yaml.js';
import { indexMdTemplate } from './templates/index-md.js';
import {
  extractionGuidelineTemplate,
  consolidationGuidelineTemplate,
  memoryManagementGuidelineTemplate,
} from './templates/guidelines.js';
import { sessionStartHookTemplate } from './templates/hooks.js';
import {
  recallSkillTemplate,
  rememberSkillTemplate,
  consolidateSkillTemplate,
  extractSkillTemplate,
  snapshotSkillTemplate,
  statusSkillTemplate,
} from './templates/skills.js';
import { memoryConventionsRuleTemplate, skillConventionsRuleTemplate } from './templates/rules.js';
import {
  conventionsMdTemplate,
  architectureMdTemplate,
  stackMdTemplate,
} from './templates/project-memory.js';

interface GenerateOptions {
  force?: boolean;
}

interface FileEntry {
  path: string;
  content: string;
  executable?: boolean;
}

export function generateScaffold(
  projectRoot: string,
  projectInfo: ProjectInfo,
  options: GenerateOptions = {},
): { created: string[]; skipped: string[] } {
  const projectName = basename(projectRoot);
  const config = readConfig(projectRoot);
  const created: string[] = [];
  const skipped: string[] = [];

  // Define all directories to create
  const dirs = [
    '.clore',
    '.clore/memory',
    '.clore/memory/project',
    '.clore/memory/domains',
    '.clore/memory/tasks',
    '.clore/memory/archive',
    '.clore/guidelines',
    '.claude',
    '.claude/hooks',
    '.claude/rules/clore',
    '.claude/skills/clore-recall',
    '.claude/skills/clore-remember',
    '.claude/skills/clore-consolidate',
    '.claude/skills/clore-extract',
    '.claude/skills/clore-snapshot',
    '.claude/skills/clore-status',
  ];

  for (const dir of dirs) {
    const fullPath = resolve(projectRoot, dir);
    if (!existsSync(fullPath)) {
      mkdirSync(fullPath, { recursive: true });
    }
  }

  // Define all files to create
  const files: FileEntry[] = [
    // .clore/ files
    { path: '.clore/clore.md', content: cloreMdTemplate(projectName, projectInfo) },
    { path: '.clore/config.yaml', content: configYamlTemplate() },
    { path: '.clore/memory/index.md', content: indexMdTemplate() },

    // Project memory layer
    { path: '.clore/memory/project/conventions.md', content: conventionsMdTemplate() },
    { path: '.clore/memory/project/architecture.md', content: architectureMdTemplate() },
    { path: '.clore/memory/project/stack.md', content: stackMdTemplate(projectInfo) },

    // Gitkeep files for empty dirs
    { path: '.clore/memory/domains/.gitkeep', content: '' },
    { path: '.clore/memory/tasks/.gitkeep', content: '' },
    { path: '.clore/memory/archive/.gitkeep', content: '' },

    // Guidelines
    { path: '.clore/guidelines/extraction.md', content: extractionGuidelineTemplate() },
    { path: '.clore/guidelines/consolidation.md', content: consolidationGuidelineTemplate() },
    { path: '.clore/guidelines/memory-management.md', content: memoryManagementGuidelineTemplate() },

    // Claude Code hooks
    { path: '.claude/hooks/clore-session-start.sh', content: sessionStartHookTemplate(config.budgets.clore_md_max_lines, config.budgets.index_md_max_lines), executable: true },

    // Claude Code rules
    { path: '.claude/rules/clore/memory-conventions.md', content: memoryConventionsRuleTemplate() },
    { path: '.claude/rules/clore/skill-conventions.md', content: skillConventionsRuleTemplate() },

    // Claude Code skills
    { path: '.claude/skills/clore-recall/SKILL.md', content: recallSkillTemplate() },
    { path: '.claude/skills/clore-remember/SKILL.md', content: rememberSkillTemplate() },
    { path: '.claude/skills/clore-consolidate/SKILL.md', content: consolidateSkillTemplate() },
    { path: '.claude/skills/clore-extract/SKILL.md', content: extractSkillTemplate() },
    { path: '.claude/skills/clore-snapshot/SKILL.md', content: snapshotSkillTemplate() },
    { path: '.claude/skills/clore-status/SKILL.md', content: statusSkillTemplate() },
  ];

  for (const file of files) {
    const fullPath = resolve(projectRoot, file.path);
    if (existsSync(fullPath) && !options.force) {
      skipped.push(file.path);
      continue;
    }
    writeFileSync(fullPath, file.content);
    if (file.executable) {
      chmodSync(fullPath, 0o755);
    }
    created.push(file.path);
  }

  return { created, skipped };
}

/**
 * Merge Clore hooks into .claude/settings.json without overwriting existing config.
 * v2: Only creates SessionStart hook. Cleans up any v1 SessionEnd hooks.
 */
export function mergeHooksIntoSettings(projectRoot: string): void {
  const settingsPath = resolve(projectRoot, '.claude', 'settings.json');

  let settings: Record<string, unknown> = {};
  if (existsSync(settingsPath)) {
    try {
      settings = JSON.parse(readFileSync(settingsPath, 'utf-8'));
    } catch {
      // If settings.json is corrupt, start fresh
      settings = {};
    }
  }

  // Ensure hooks object exists
  if (!settings.hooks || typeof settings.hooks !== 'object') {
    settings.hooks = {};
  }

  const hooks = settings.hooks as Record<string, unknown[]>;

  // SessionStart hook (command type) — matcher group format
  // Omit matcher to run on all session start types (startup, resume, clear, compact)
  const sessionStartMatcherGroup = {
    hooks: [
      {
        type: 'command',
        command: 'bash .claude/hooks/clore-session-start.sh',
      },
    ],
  };

  if (!hooks.SessionStart) {
    hooks.SessionStart = [];
  }
  const sessionStartGroups = hooks.SessionStart as Record<string, unknown>[];
  const hasSessionStart = sessionStartGroups.some((group) => {
    const groupHooks = (group as { hooks?: Record<string, string>[] }).hooks;
    return groupHooks?.some((h) => h.command?.includes('clore-session-start'));
  });
  if (!hasSessionStart) {
    sessionStartGroups.push(sessionStartMatcherGroup);
  }

  // v2 cleanup: Remove any v1 SessionEnd clore hooks
  if (hooks.SessionEnd) {
    const sessionEndGroups = hooks.SessionEnd as Record<string, unknown>[];
    hooks.SessionEnd = sessionEndGroups.filter((group) => {
      const groupHooks = (group as { hooks?: Record<string, string>[] }).hooks;
      return !groupHooks?.some((h) => h.command?.includes('clore-session-end'));
    });
    // Remove the SessionEnd key entirely if empty
    if ((hooks.SessionEnd as unknown[]).length === 0) {
      delete hooks.SessionEnd;
    }
  }

  writeFileSync(settingsPath, JSON.stringify(settings, null, 2) + '\n');
}
