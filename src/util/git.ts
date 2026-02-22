import { execSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Find the git root by walking up from the given directory.
 * Returns null if not in a git repo.
 */
export function findGitRoot(from: string = process.cwd()): string | null {
  try {
    const result = execSync('git rev-parse --show-toplevel', {
      cwd: from,
      encoding: 'utf-8',
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    return result.trim();
  } catch {
    return null;
  }
}

/**
 * Find the project root. Prefers git root, falls back to cwd.
 */
export function findProjectRoot(): string {
  return findGitRoot() ?? process.cwd();
}

/**
 * Append a pattern to .gitignore if not already present.
 */
export function addToGitignore(projectRoot: string, pattern: string): void {
  const gitignorePath = resolve(projectRoot, '.gitignore');

  let content = '';
  if (existsSync(gitignorePath)) {
    content = readFileSync(gitignorePath, 'utf-8');
  }

  const lines = content.split('\n');
  if (!lines.some(line => line.trim() === pattern.trim())) {
    const separator = content.endsWith('\n') || content === '' ? '' : '\n';
    writeFileSync(gitignorePath, content + separator + pattern + '\n');
  }
}
