import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdirSync, rmSync, existsSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { generateScaffold, mergeHooksIntoSettings } from '../src/scaffold/generator.js';
import type { ProjectInfo } from '../src/util/detect.js';

const TMP = resolve(import.meta.dirname, '__tmp_generator');

const baseInfo: ProjectInfo = {
  languages: ['TypeScript'],
  frameworks: ['React'],
  tools: ['npm', 'Vitest'],
};

const EXPECTED_SCAFFOLD_FILES = [
  '.clore/clore.md',
  '.clore/config.yaml',
  '.clore/memory/index.md',
  '.clore/memory/project/conventions.md',
  '.clore/memory/project/architecture.md',
  '.clore/memory/project/stack.md',
  '.clore/memory/domains/.gitkeep',
  '.clore/memory/tasks/.gitkeep',
  '.clore/memory/archive/.gitkeep',
  '.clore/guidelines/extraction.md',
  '.clore/guidelines/consolidation.md',
  '.clore/guidelines/memory-management.md',
  '.claude/hooks/clore-session-start.sh',
  '.claude/rules/clore/memory-conventions.md',
  '.claude/rules/clore/skill-conventions.md',
  '.claude/skills/clore-recall/SKILL.md',
  '.claude/skills/clore-remember/SKILL.md',
  '.claude/skills/clore-consolidate/SKILL.md',
  '.claude/skills/clore-extract/SKILL.md',
  '.claude/skills/clore-snapshot/SKILL.md',
  '.claude/skills/clore-status/SKILL.md',
];

beforeEach(() => {
  rmSync(TMP, { recursive: true, force: true });
  mkdirSync(TMP, { recursive: true });
});

afterEach(() => {
  rmSync(TMP, { recursive: true, force: true });
});

describe('generateScaffold', () => {
  it('creates all expected directories', () => {
    generateScaffold(TMP, baseInfo);

    const expectedDirs = [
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

    for (const dir of expectedDirs) {
      expect(existsSync(resolve(TMP, dir)), `${dir} should exist`).toBe(true);
    }
  });

  it('creates all expected files', () => {
    const { created } = generateScaffold(TMP, baseInfo);

    expect(created).toHaveLength(EXPECTED_SCAFFOLD_FILES.length);

    const criticalFiles = [
      '.clore/clore.md',
      '.clore/config.yaml',
      '.clore/memory/index.md',
      '.clore/guidelines/extraction.md',
      '.claude/hooks/clore-session-start.sh',
      '.claude/rules/clore/memory-conventions.md',
      '.claude/rules/clore/skill-conventions.md',
      '.claude/skills/clore-recall/SKILL.md',
      '.claude/skills/clore-remember/SKILL.md',
      '.claude/skills/clore-consolidate/SKILL.md',
      '.claude/skills/clore-extract/SKILL.md',
      '.claude/skills/clore-snapshot/SKILL.md',
      '.claude/skills/clore-status/SKILL.md',
    ];

    for (const file of criticalFiles) {
      expect(existsSync(resolve(TMP, file)), `${file} should exist`).toBe(true);
    }
  });

  it('populates clore.md with detected project info', () => {
    generateScaffold(TMP, baseInfo);
    const content = readFileSync(resolve(TMP, '.clore/clore.md'), 'utf-8');

    expect(content).toContain('TypeScript');
    expect(content).toContain('React');
    expect(content).toContain('npm');
  });

  it('makes session-start hook executable', () => {
    generateScaffold(TMP, baseInfo);
    const hookPath = resolve(TMP, '.claude/hooks/clore-session-start.sh');
    const stats = statSync(hookPath);
    // Check executable bit (owner)
    expect(stats.mode & 0o100).toBeTruthy();
  });

  it('populates stack.md with detected languages and tools', () => {
    generateScaffold(TMP, baseInfo);
    const content = readFileSync(resolve(TMP, '.clore/memory/project/stack.md'), 'utf-8');

    expect(content).toContain('- TypeScript');
    expect(content).toContain('- React');
    expect(content).toContain('- npm');
    expect(content).toContain('- Vitest');
  });

  it('does not overwrite existing files without --force', () => {
    generateScaffold(TMP, baseInfo);

    // Modify clore.md
    const cloreMdPath = resolve(TMP, '.clore/clore.md');
    writeFileSync(cloreMdPath, 'my custom content');

    // Run again without force
    const { skipped } = generateScaffold(TMP, baseInfo);

    expect(skipped).toContain('.clore/clore.md');
    expect(readFileSync(cloreMdPath, 'utf-8')).toBe('my custom content');
  });

  it('overwrites existing files with --force', () => {
    generateScaffold(TMP, baseInfo);

    const cloreMdPath = resolve(TMP, '.clore/clore.md');
    writeFileSync(cloreMdPath, 'my custom content');

    // Run again with force
    const { created } = generateScaffold(TMP, baseInfo, { force: true });

    expect(created).toContain('.clore/clore.md');
    expect(readFileSync(cloreMdPath, 'utf-8')).not.toBe('my custom content');
    expect(readFileSync(cloreMdPath, 'utf-8')).toContain('TypeScript');
  });

  it('config.yaml contains correct budget defaults', () => {
    generateScaffold(TMP, baseInfo);
    const content = readFileSync(resolve(TMP, '.clore/config.yaml'), 'utf-8');

    expect(content).toContain('clore_md_max_lines: 200');
    expect(content).toContain('index_md_max_lines: 100');
    expect(content).toContain('memory_file_max_lines: 200');
    expect(content).toContain('max_learnings_per_session: 15');
  });

  it('config.yaml contains skills.core list', () => {
    generateScaffold(TMP, baseInfo);
    const content = readFileSync(resolve(TMP, '.clore/config.yaml'), 'utf-8');

    expect(content).toContain('skills:');
    expect(content).toContain('clore-recall');
    expect(content).toContain('clore-extract');
    expect(content).toContain('clore-snapshot');
    expect(content).toContain('clore-status');
  });

  it('skills have correct YAML frontmatter', () => {
    generateScaffold(TMP, baseInfo);

    const recallSkill = readFileSync(resolve(TMP, '.claude/skills/clore-recall/SKILL.md'), 'utf-8');
    expect(recallSkill).toMatch(/^---\nname: clore-recall/);
    expect(recallSkill).toContain('user_invocable: true');

    const rememberSkill = readFileSync(resolve(TMP, '.claude/skills/clore-remember/SKILL.md'), 'utf-8');
    expect(rememberSkill).toMatch(/^---\nname: clore-remember/);

    const consolidateSkill = readFileSync(resolve(TMP, '.claude/skills/clore-consolidate/SKILL.md'), 'utf-8');
    expect(consolidateSkill).toMatch(/^---\nname: clore-consolidate/);

    const extractSkill = readFileSync(resolve(TMP, '.claude/skills/clore-extract/SKILL.md'), 'utf-8');
    expect(extractSkill).toMatch(/^---\nname: clore-extract/);
    expect(extractSkill).toContain('user_invocable: true');

    const snapshotSkill = readFileSync(resolve(TMP, '.claude/skills/clore-snapshot/SKILL.md'), 'utf-8');
    expect(snapshotSkill).toMatch(/^---\nname: clore-snapshot/);
    expect(snapshotSkill).toContain('user_invocable: true');

    const statusSkill = readFileSync(resolve(TMP, '.claude/skills/clore-status/SKILL.md'), 'utf-8');
    expect(statusSkill).toMatch(/^---\nname: clore-status/);
    expect(statusSkill).toContain('user_invocable: true');
  });

  it('session-start hook respects custom budget values from config', () => {
    // Pre-create config.yaml with custom budgets before scaffolding
    mkdirSync(resolve(TMP, '.clore'), { recursive: true });
    writeFileSync(
      resolve(TMP, '.clore/config.yaml'),
      `version: "2.0.0"
budgets:
  clore_md_max_lines: 350
  index_md_max_lines: 150
`,
    );

    generateScaffold(TMP, baseInfo, { force: true });
    const hook = readFileSync(resolve(TMP, '.claude/hooks/clore-session-start.sh'), 'utf-8');

    expect(hook).toContain('head -n 350');
    expect(hook).toContain('head -n 150');
    expect(hook).not.toContain('head -n 200');
    expect(hook).not.toContain('head -n 100');
  });

  it('session-start hook reads clore.md and index.md with v2 budgets', () => {
    generateScaffold(TMP, baseInfo);
    const hook = readFileSync(resolve(TMP, '.claude/hooks/clore-session-start.sh'), 'utf-8');

    expect(hook).toContain('#!/usr/bin/env bash');
    expect(hook).toContain('clore.md');
    expect(hook).toContain('index.md');
    expect(hook).toContain('head -n 200');
    expect(hook).toContain('head -n 100');
  });

  it('session-start hook lists all 6 skills', () => {
    generateScaffold(TMP, baseInfo);
    const hook = readFileSync(resolve(TMP, '.claude/hooks/clore-session-start.sh'), 'utf-8');

    expect(hook).toContain('/clore-recall');
    expect(hook).toContain('/clore-remember');
    expect(hook).toContain('/clore-consolidate');
    expect(hook).toContain('/clore-extract');
    expect(hook).toContain('/clore-snapshot');
    expect(hook).toContain('/clore-status');
  });

  it('does not create session-end hook', () => {
    generateScaffold(TMP, baseInfo);
    expect(existsSync(resolve(TMP, '.claude/hooks/clore-session-end.sh'))).toBe(false);
  });

  it('does not create memory/raw directory', () => {
    generateScaffold(TMP, baseInfo);
    expect(existsSync(resolve(TMP, '.clore/memory/raw'))).toBe(false);
  });
});

describe('mergeHooksIntoSettings', () => {
  it('creates settings.json with only SessionStart hook', () => {
    generateScaffold(TMP, baseInfo);
    mergeHooksIntoSettings(TMP);
    const settingsPath = resolve(TMP, '.claude/settings.json');
    expect(existsSync(settingsPath)).toBe(true);

    const settings = JSON.parse(readFileSync(settingsPath, 'utf-8'));
    expect(settings.hooks.SessionStart).toHaveLength(1);
    expect(settings.hooks.SessionStart[0].hooks).toHaveLength(1);
    expect(settings.hooks.SessionStart[0].matcher).toBeUndefined();
    // No SessionEnd hook in v2
    expect(settings.hooks.SessionEnd).toBeUndefined();
  });

  it('preserves existing hooks when merging', () => {
    mkdirSync(resolve(TMP, '.claude'), { recursive: true });
    writeFileSync(
      resolve(TMP, '.claude/settings.json'),
      JSON.stringify({
        hooks: {
          SessionStart: [{ hooks: [{ type: 'command', command: 'echo hello' }] }],
        },
        someOtherKey: true,
      }),
    );

    generateScaffold(TMP, baseInfo);
    mergeHooksIntoSettings(TMP);

    const settings = JSON.parse(readFileSync(resolve(TMP, '.claude/settings.json'), 'utf-8'));
    // Should have both the original matcher group and the clore matcher group
    expect(settings.hooks.SessionStart.length).toBeGreaterThanOrEqual(2);
    expect(settings.hooks.SessionStart[0].hooks[0].command).toBe('echo hello');
    expect(settings.someOtherKey).toBe(true);
  });

  it('does not duplicate clore hooks on repeated runs', () => {
    generateScaffold(TMP, baseInfo);
    mergeHooksIntoSettings(TMP);
    mergeHooksIntoSettings(TMP);
    mergeHooksIntoSettings(TMP);

    const settings = JSON.parse(readFileSync(resolve(TMP, '.claude/settings.json'), 'utf-8'));
    const cloreGroups = settings.hooks.SessionStart.filter(
      (group: { hooks?: Record<string, string>[] }) =>
        group.hooks?.some((h) => h.command?.includes('clore-session-start')),
    );
    expect(cloreGroups).toHaveLength(1);
  });

  it('removes v1 SessionEnd clore hooks on upgrade', () => {
    mkdirSync(resolve(TMP, '.claude'), { recursive: true });
    writeFileSync(
      resolve(TMP, '.claude/settings.json'),
      JSON.stringify({
        hooks: {
          SessionStart: [
            { hooks: [{ type: 'command', command: 'bash .claude/hooks/clore-session-start.sh' }] },
          ],
          SessionEnd: [
            { hooks: [{ type: 'command', command: 'bash .claude/hooks/clore-session-end.sh' }] },
          ],
        },
      }),
    );

    mergeHooksIntoSettings(TMP);

    const settings = JSON.parse(readFileSync(resolve(TMP, '.claude/settings.json'), 'utf-8'));
    expect(settings.hooks.SessionEnd).toBeUndefined();
    expect(settings.hooks.SessionStart).toHaveLength(1);
  });

  it('preserves non-clore SessionEnd hooks during upgrade', () => {
    mkdirSync(resolve(TMP, '.claude'), { recursive: true });
    writeFileSync(
      resolve(TMP, '.claude/settings.json'),
      JSON.stringify({
        hooks: {
          SessionEnd: [
            { hooks: [{ type: 'command', command: 'bash .claude/hooks/clore-session-end.sh' }] },
            { hooks: [{ type: 'command', command: 'echo goodbye' }] },
          ],
        },
      }),
    );

    mergeHooksIntoSettings(TMP);

    const settings = JSON.parse(readFileSync(resolve(TMP, '.claude/settings.json'), 'utf-8'));
    // Should keep the non-clore hook
    expect(settings.hooks.SessionEnd).toHaveLength(1);
    expect(settings.hooks.SessionEnd[0].hooks[0].command).toBe('echo goodbye');
  });
});
