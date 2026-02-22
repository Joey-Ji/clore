import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { detectProject } from '../src/util/detect.js';

const TMP = resolve(import.meta.dirname, '__tmp_detect');

function setup(files: Record<string, string>) {
  mkdirSync(TMP, { recursive: true });
  for (const [name, content] of Object.entries(files)) {
    const filePath = resolve(TMP, name);
    mkdirSync(resolve(filePath, '..'), { recursive: true });
    writeFileSync(filePath, content);
  }
}

beforeEach(() => {
  rmSync(TMP, { recursive: true, force: true });
});

afterEach(() => {
  rmSync(TMP, { recursive: true, force: true });
});

describe('detectProject', () => {
  it('detects a TypeScript + React project from package.json', () => {
    setup({
      'package.json': JSON.stringify({
        dependencies: { react: '^18', 'react-dom': '^18' },
        devDependencies: { typescript: '^5', vitest: '^1' },
      }),
      'tsconfig.json': '{}',
    });

    const info = detectProject(TMP);
    expect(info.languages).toContain('JavaScript');
    expect(info.languages).toContain('TypeScript');
    expect(info.frameworks).toContain('React');
    expect(info.tools).toContain('Vitest');
  });

  it('detects a plain JavaScript project without TypeScript', () => {
    setup({
      'package.json': JSON.stringify({
        dependencies: { express: '^4' },
      }),
    });

    const info = detectProject(TMP);
    expect(info.languages).toEqual(['JavaScript']);
    expect(info.languages).not.toContain('TypeScript');
    expect(info.frameworks).toContain('Express');
  });

  it('detects Python from pyproject.toml', () => {
    setup({ 'pyproject.toml': '[tool.poetry]\nname = "myapp"' });
    const info = detectProject(TMP);
    expect(info.languages).toContain('Python');
  });

  it('detects Go from go.mod', () => {
    setup({ 'go.mod': 'module example.com/myapp\ngo 1.21' });
    const info = detectProject(TMP);
    expect(info.languages).toContain('Go');
  });

  it('detects Rust from Cargo.toml', () => {
    setup({ 'Cargo.toml': '[package]\nname = "myapp"' });
    const info = detectProject(TMP);
    expect(info.languages).toContain('Rust');
    expect(info.tools).toContain('Cargo');
  });

  it('detects multiple languages in a polyglot project', () => {
    setup({
      'package.json': JSON.stringify({ dependencies: {} }),
      'go.mod': 'module example.com/api',
      'pyproject.toml': '',
    });

    const info = detectProject(TMP);
    expect(info.languages).toContain('JavaScript');
    expect(info.languages).toContain('Go');
    expect(info.languages).toContain('Python');
  });

  it('returns empty arrays for an empty directory', () => {
    mkdirSync(TMP, { recursive: true });
    const info = detectProject(TMP);
    expect(info.languages).toEqual([]);
    expect(info.frameworks).toEqual([]);
    expect(info.tools).toEqual([]);
  });

  it('detects pnpm from pnpm-lock.yaml', () => {
    setup({
      'package.json': JSON.stringify({ dependencies: {} }),
      'pnpm-lock.yaml': 'lockfileVersion: 5.4',
    });

    const info = detectProject(TMP);
    expect(info.tools).toContain('pnpm');
    expect(info.tools).not.toContain('Yarn');
  });

  it('detects Next.js framework', () => {
    setup({
      'package.json': JSON.stringify({
        dependencies: { next: '^14', react: '^18' },
      }),
    });

    const info = detectProject(TMP);
    expect(info.frameworks).toContain('Next.js');
    expect(info.frameworks).toContain('React');
  });

  it('handles malformed package.json gracefully', () => {
    setup({ 'package.json': 'not valid json {{{' });
    const info = detectProject(TMP);
    // Should still detect JavaScript (file exists) but not crash
    expect(info.languages).toContain('JavaScript');
  });
});
