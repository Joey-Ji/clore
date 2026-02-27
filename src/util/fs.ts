import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Count the number of lines in a file.
 * Returns 0 if the file does not exist or is empty.
 */
export function countLines(filePath: string): number {
  if (!existsSync(filePath)) return 0;
  const content = readFileSync(filePath, 'utf-8');
  if (content.length === 0) return 0;
  return content.trimEnd().split('\n').length;
}

/**
 * Check if the Clore SessionStart hook is registered in .claude/settings.json.
 */
export function hasCloreSessionHook(projectRoot: string): boolean {
  const settingsPath = resolve(projectRoot, '.claude', 'settings.json');
  if (!existsSync(settingsPath)) return false;

  try {
    const settings = JSON.parse(readFileSync(settingsPath, 'utf-8'));
    const hooks = settings.hooks || {};
    return (hooks.SessionStart || []).some(
      (group: { hooks?: Record<string, string>[] }) =>
        group.hooks?.some((h) => h.command?.includes('clore-session-start')),
    );
  } catch {
    return false;
  }
}
