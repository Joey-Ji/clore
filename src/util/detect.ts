import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export interface ProjectInfo {
  languages: string[];
  frameworks: string[];
  tools: string[];
}

/**
 * Auto-detect project language, frameworks, and tools from config files.
 */
export function detectProject(projectRoot: string): ProjectInfo {
  const info: ProjectInfo = { languages: [], frameworks: [], tools: [] };

  // Node.js / JavaScript / TypeScript
  const pkgPath = resolve(projectRoot, 'package.json');
  if (existsSync(pkgPath)) {
    info.languages.push('JavaScript');
    info.tools.push('npm');
    try {
      const pkg = JSON.parse(readFileSync(pkgPath, 'utf-8'));
      const allDeps = { ...pkg.dependencies, ...pkg.devDependencies };

      if (existsSync(resolve(projectRoot, 'tsconfig.json')) || allDeps['typescript']) {
        info.languages.push('TypeScript');
      }
      if (allDeps['react'] || allDeps['react-dom']) info.frameworks.push('React');
      if (allDeps['next']) info.frameworks.push('Next.js');
      if (allDeps['vue']) info.frameworks.push('Vue');
      if (allDeps['svelte']) info.frameworks.push('Svelte');
      if (allDeps['express']) info.frameworks.push('Express');
      if (allDeps['fastify']) info.frameworks.push('Fastify');
      if (allDeps['vitest']) info.tools.push('Vitest');
      if (allDeps['jest']) info.tools.push('Jest');

      if (existsSync(resolve(projectRoot, 'bun.lockb'))) info.tools.push('Bun');
      else if (existsSync(resolve(projectRoot, 'pnpm-lock.yaml'))) info.tools.push('pnpm');
      else if (existsSync(resolve(projectRoot, 'yarn.lock'))) info.tools.push('Yarn');
    } catch { /* ignore parse errors */ }
  }

  // Python
  if (existsSync(resolve(projectRoot, 'pyproject.toml')) ||
      existsSync(resolve(projectRoot, 'setup.py')) ||
      existsSync(resolve(projectRoot, 'requirements.txt'))) {
    info.languages.push('Python');
  }

  // Go
  if (existsSync(resolve(projectRoot, 'go.mod'))) {
    info.languages.push('Go');
  }

  // Rust
  if (existsSync(resolve(projectRoot, 'Cargo.toml'))) {
    info.languages.push('Rust');
    info.tools.push('Cargo');
  }

  // Java / Kotlin
  if (existsSync(resolve(projectRoot, 'pom.xml'))) {
    info.languages.push('Java');
    info.tools.push('Maven');
  }
  if (existsSync(resolve(projectRoot, 'build.gradle')) || existsSync(resolve(projectRoot, 'build.gradle.kts'))) {
    info.languages.push('Java');
    info.tools.push('Gradle');
  }

  // Ruby
  if (existsSync(resolve(projectRoot, 'Gemfile'))) {
    info.languages.push('Ruby');
    if (existsSync(resolve(projectRoot, 'config/routes.rb'))) info.frameworks.push('Rails');
  }

  // Deduplicate
  info.languages = [...new Set(info.languages)];
  info.frameworks = [...new Set(info.frameworks)];
  info.tools = [...new Set(info.tools)];

  return info;
}
