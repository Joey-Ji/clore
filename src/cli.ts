#!/usr/bin/env node
import { Command } from 'commander';
import { initCommand } from './commands/init.js';
import { statusCommand } from './commands/status.js';
import { inspectCommand } from './commands/inspect.js';
import { doctorCommand } from './commands/doctor.js';

function run(argv: string[]): void {
  const program = new Command();

  program
    .name('clore')
    .description('Next-generation memory framework for AI coding agents')
    .version('0.1.0');

  program
    .command('init')
    .description('Scaffold .clore/ and merge hooks into .claude/settings.json')
    .option('--force', 'Overwrite existing files')
    .action(initCommand);

  program
    .command('status')
    .description('Dashboard: line budgets, file counts, memory health per layer')
    .action(statusCommand);

  program
    .command('inspect')
    .description('Preview exactly what context would be injected next session')
    .action(inspectCommand);

  program
    .command('doctor')
    .description('Diagnose common issues with a Clore installation and suggest fixes')
    .action(doctorCommand);

  program.parse(argv);
}

run(process.argv);
