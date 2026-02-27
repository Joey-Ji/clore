import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import yaml from 'js-yaml';

export interface CloreConfig {
  version: string;
  budgets: {
    clore_md_max_lines: number;
    index_md_max_lines: number;
    memory_file_max_lines: number;
    max_learnings_per_session: number;
  };
  layers: {
    project: boolean;
    domains: boolean;
    tasks: boolean;
  };
  skills: {
    core: string[];
  };
}

const DEFAULT_CONFIG: CloreConfig = {
  version: '2.0.0',
  budgets: {
    clore_md_max_lines: 200,
    index_md_max_lines: 100,
    memory_file_max_lines: 200,
    max_learnings_per_session: 15,
  },
  layers: {
    project: true,
    domains: true,
    tasks: true,
  },
  skills: {
    core: [
      'clore-recall',
      'clore-remember',
      'clore-consolidate',
      'clore-extract',
      'clore-snapshot',
      'clore-status',
    ],
  },
};

/**
 * Read .clore/config.yaml, returning defaults if not found.
 */
export function readConfig(projectRoot: string): CloreConfig {
  const configPath = resolve(projectRoot, '.clore', 'config.yaml');

  if (!existsSync(configPath)) {
    return DEFAULT_CONFIG;
  }

  try {
    const raw = readFileSync(configPath, 'utf-8');
    const parsed = yaml.load(raw) as Partial<CloreConfig>;
    return {
      ...DEFAULT_CONFIG,
      ...parsed,
      budgets: { ...DEFAULT_CONFIG.budgets, ...(parsed.budgets ?? {}) },
      layers: { ...DEFAULT_CONFIG.layers, ...(parsed.layers ?? {}) },
      skills: { core: parsed.skills?.core ?? DEFAULT_CONFIG.skills.core },
    };
  } catch {
    return DEFAULT_CONFIG;
  }
}
