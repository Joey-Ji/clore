import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdirSync, rmSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { execSync } from 'node:child_process';
import { generateScaffold, mergeHooksIntoSettings } from '../src/scaffold/generator.js';
import type { ProjectInfo } from '../src/util/detect.js';

const TMP = resolve(import.meta.dirname, '__tmp_edge');
const CLI = resolve(import.meta.dirname, '..', 'dist', 'cli.js');

const emptyInfo: ProjectInfo = { languages: [], frameworks: [], tools: [] };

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

describe('edge cases: scaffold generator', () => {
  it('handles project root with spaces in path', () => {
    const spacePath = resolve(TMP, 'my cool project');
    mkdirSync(spacePath, { recursive: true });

    const { created } = generateScaffold(spacePath, emptyInfo);
    expect(created).toHaveLength(EXPECTED_SCAFFOLD_FILES.length);
    expect(existsSync(resolve(spacePath, '.clore/clore.md'))).toBe(true);
  });

  it('generates stack.md with placeholder text when no stack detected', () => {
    generateScaffold(TMP, emptyInfo);
    const content = readFileSync(resolve(TMP, '.clore/memory/project/stack.md'), 'utf-8');

    expect(content).toContain('Document languages and their versions as discovered.');
    expect(content).toContain('Document frameworks and their versions as discovered.');
    expect(content).toContain('Document development tools');
  });

  it('generates valid clore.md even with no detected stack', () => {
    generateScaffold(TMP, emptyInfo);
    const content = readFileSync(resolve(TMP, '.clore/clore.md'), 'utf-8');

    expect(content).toContain('Not detected');
    expect(content).not.toContain('undefined');
    expect(content).not.toContain('null');
  });

  it('scaffold works when .claude/ already exists with other files', () => {
    mkdirSync(resolve(TMP, '.claude'), { recursive: true });
    writeFileSync(resolve(TMP, '.claude/CLAUDE.md'), '# My project rules');

    const { created } = generateScaffold(TMP, emptyInfo);
    expect(created).toHaveLength(EXPECTED_SCAFFOLD_FILES.length);

    // Original file should be untouched
    expect(readFileSync(resolve(TMP, '.claude/CLAUDE.md'), 'utf-8')).toBe('# My project rules');
  });

  it('scaffold works when .clore/ partially exists', () => {
    // Simulate a partial/interrupted previous init
    mkdirSync(resolve(TMP, '.clore/memory/project'), { recursive: true });
    writeFileSync(resolve(TMP, '.clore/clore.md'), 'custom content');

    const { created, skipped } = generateScaffold(TMP, emptyInfo);

    // clore.md should be skipped (exists), other files created
    expect(skipped).toContain('.clore/clore.md');
    expect(created.length).toBeGreaterThan(0);
    expect(readFileSync(resolve(TMP, '.clore/clore.md'), 'utf-8')).toBe('custom content');
  });
});

describe('edge cases: v1 to v2 upgrade', () => {
  it('removes v1 SessionEnd hook and raw directory references', () => {
    // Simulate v1 state
    generateScaffold(TMP, emptyInfo);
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

    // Run v2 merge
    mergeHooksIntoSettings(TMP);

    const settings = JSON.parse(readFileSync(resolve(TMP, '.claude/settings.json'), 'utf-8'));
    expect(settings.hooks.SessionEnd).toBeUndefined();
    expect(settings.hooks.SessionStart).toHaveLength(1);
  });
});

describe('edge cases: mergeHooksIntoSettings', () => {
  it('handles corrupt settings.json gracefully', () => {
    generateScaffold(TMP, emptyInfo);
    writeFileSync(resolve(TMP, '.claude/settings.json'), 'not json!!!');

    // Should not throw — starts fresh
    mergeHooksIntoSettings(TMP);

    const settings = JSON.parse(readFileSync(resolve(TMP, '.claude/settings.json'), 'utf-8'));
    expect(settings.hooks.SessionStart).toHaveLength(1);
    expect(settings.hooks.SessionStart[0].matcher).toBeUndefined();
    expect(settings.hooks.SessionStart[0].hooks).toHaveLength(1);
  });

  it('handles settings.json with hooks but no SessionStart', () => {
    generateScaffold(TMP, emptyInfo);
    writeFileSync(
      resolve(TMP, '.claude/settings.json'),
      JSON.stringify({
        hooks: {
          PreToolUse: [{ matcher: 'Bash', hooks: [{ type: 'command', command: 'echo pre' }] }],
        },
      }),
    );

    mergeHooksIntoSettings(TMP);

    const settings = JSON.parse(readFileSync(resolve(TMP, '.claude/settings.json'), 'utf-8'));
    // Should add SessionStart without clobbering PreToolUse
    expect(settings.hooks.SessionStart).toHaveLength(1);
    expect(settings.hooks.PreToolUse).toHaveLength(1);
  });

  it('handles settings.json with non-object hooks key', () => {
    generateScaffold(TMP, emptyInfo);
    writeFileSync(
      resolve(TMP, '.claude/settings.json'),
      JSON.stringify({ hooks: 'invalid' }),
    );

    mergeHooksIntoSettings(TMP);

    const settings = JSON.parse(readFileSync(resolve(TMP, '.claude/settings.json'), 'utf-8'));
    expect(settings.hooks.SessionStart).toHaveLength(1);
    expect(settings.hooks.SessionStart[0].hooks).toHaveLength(1);
  });
});

describe('edge cases: CLI commands', () => {
  it('clore status fails gracefully without init', () => {
    execSync('git init', { cwd: TMP, stdio: 'pipe' });
    const output = execSync(`node ${CLI} status`, {
      cwd: TMP,
      encoding: 'utf-8',
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    expect(output).toContain('not initialized');
  });

  it('clore inspect fails gracefully without init', () => {
    execSync('git init', { cwd: TMP, stdio: 'pipe' });
    const output = execSync(`node ${CLI} inspect`, {
      cwd: TMP,
      encoding: 'utf-8',
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    expect(output).toContain('not initialized');
  });

  it('clore init + status round-trip works', () => {
    execSync('git init', { cwd: TMP, stdio: 'pipe' });

    execSync(`node ${CLI} init`, { cwd: TMP, encoding: 'utf-8' });
    const status = execSync(`node ${CLI} status`, { cwd: TMP, encoding: 'utf-8' });

    expect(status).toContain('clore.md');
    expect(status).toContain('index.md');
    expect(status).toContain('SessionStart hook');
    expect(status).toContain('✓');
    // Should not contain SessionEnd in v2
    expect(status).not.toContain('SessionEnd');
  });

  it('clore init + inspect round-trip works', () => {
    execSync('git init', { cwd: TMP, stdio: 'pipe' });

    execSync(`node ${CLI} init`, { cwd: TMP, encoding: 'utf-8' });
    const output = execSync(`node ${CLI} inspect`, { cwd: TMP, encoding: 'utf-8' });

    expect(output).toContain('Project Context');
    expect(output).toContain('Memory Index');
    expect(output).toContain('/clore-recall');
    expect(output).toContain('/clore-extract');
    expect(output).toContain('/clore-snapshot');
    expect(output).toContain('/clore-status');
  });

  it('session-start hook works in an initialized project', () => {
    execSync('git init', { cwd: TMP, stdio: 'pipe' });
    execSync(`node ${CLI} init`, { cwd: TMP, encoding: 'utf-8' });

    const output = execSync('bash .claude/hooks/clore-session-start.sh', {
      cwd: TMP,
      encoding: 'utf-8',
    });

    expect(output).toContain('CLORE CONTEXT START');
    expect(output).toContain('CLORE CONTEXT END');
    expect(output).toContain('Memory Index');
  });
});
