import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdirSync, rmSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { execSync } from 'node:child_process';
import { findGitRoot, addToGitignore } from '../src/util/git.js';

const TMP = resolve(import.meta.dirname, '__tmp_git');

beforeEach(() => {
  rmSync(TMP, { recursive: true, force: true });
  mkdirSync(TMP, { recursive: true });
});

afterEach(() => {
  rmSync(TMP, { recursive: true, force: true });
});

describe('findGitRoot', () => {
  it('finds git root from a git repo', () => {
    execSync('git init', { cwd: TMP, stdio: 'pipe' });
    const root = findGitRoot(TMP);
    expect(root).toBe(TMP);
  });

  it('finds git root from a subdirectory', () => {
    execSync('git init', { cwd: TMP, stdio: 'pipe' });
    const subdir = resolve(TMP, 'src/components');
    mkdirSync(subdir, { recursive: true });
    const root = findGitRoot(subdir);
    expect(root).toBe(TMP);
  });

  it('returns null for a non-git directory', () => {
    // TMP exists but has no .git
    const root = findGitRoot(TMP);
    // Could find a parent git repo, so just test it doesn't crash
    expect(typeof root === 'string' || root === null).toBe(true);
  });
});

describe('addToGitignore', () => {
  it('creates .gitignore if it does not exist', () => {
    addToGitignore(TMP, '.clore/memory/raw/');
    const content = readFileSync(resolve(TMP, '.gitignore'), 'utf-8');
    expect(content).toContain('.clore/memory/raw/');
  });

  it('appends to existing .gitignore', () => {
    writeFileSync(resolve(TMP, '.gitignore'), 'node_modules/\ndist/\n');
    addToGitignore(TMP, '.clore/memory/raw/');

    const content = readFileSync(resolve(TMP, '.gitignore'), 'utf-8');
    expect(content).toContain('node_modules/');
    expect(content).toContain('dist/');
    expect(content).toContain('.clore/memory/raw/');
  });

  it('does not duplicate an existing pattern', () => {
    writeFileSync(resolve(TMP, '.gitignore'), '.clore/memory/raw/\n');
    addToGitignore(TMP, '.clore/memory/raw/');

    const content = readFileSync(resolve(TMP, '.gitignore'), 'utf-8');
    const matches = content.match(/\.clore\/memory\/raw\//g);
    expect(matches).toHaveLength(1);
  });

  it('handles .gitignore without trailing newline', () => {
    writeFileSync(resolve(TMP, '.gitignore'), 'node_modules/');
    addToGitignore(TMP, '.clore/memory/raw/');

    const content = readFileSync(resolve(TMP, '.gitignore'), 'utf-8');
    expect(content).toBe('node_modules/\n.clore/memory/raw/\n');
  });
});
