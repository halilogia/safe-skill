import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { main } from '../src/cli.ts';
import { resolveLang, stripLangFlag } from '../src/i18n.ts';
import {
  analyzeProject,
  detectTechnologies,
  matchSkills,
  sanitizeQuery,
  techToKeyword
} from '../src/project_analyzer.ts';

test('cli - --help returns code 0', async () => {
  const code = await main(['--help']);
  assert.equal(code, 0);
});

test('cli - search query returns code 0', async () => {
  const code = await main(['search', 'frontend']);
  assert.equal(code, 0);
});

test('cli - invalid command returns error code 1', async () => {
  const code = await main(['nonexistent-command-xyz']);
  assert.equal(code, 1);
});

test('project_analyzer - detectTechnologies & matchSkills work on TypeScript project', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'safe-skill-analyzer-'));
  try {
    fs.writeFileSync(path.join(tmpDir, 'package.json'), JSON.stringify({ dependencies: { zod: '^3.0.0' } }));
    fs.writeFileSync(path.join(tmpDir, 'tsconfig.json'), '{}');

    const techs = detectTechnologies(tmpDir);
    assert.ok(techs.some((t) => t.technology === 'TypeScript (Node.js)'));
    assert.ok(techs.some((t) => t.technology === 'Zod Runtime Validator'));

    const matched = matchSkills(tmpDir, techs);
    assert.ok(matched.some((m) => m.name === 'core-docs'));
    assert.ok(matched.some((m) => m.name === 'frontend-design'));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('project_analyzer - analyzeProject checks ecosystem skill/rule directories for missingWorkflow', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'safe-skill-eco-'));
  try {
    const reportEmpty = analyzeProject(tmpDir);
    assert.equal(reportEmpty.missingWorkflow, true);

    const claudeSkillDir = path.join(tmpDir, '.claude', 'skills', 'my-skill');
    fs.mkdirSync(claudeSkillDir, { recursive: true });
    fs.writeFileSync(path.join(claudeSkillDir, 'SKILL.md'), '# My Skill');

    const reportWithClaude = analyzeProject(tmpDir);
    assert.equal(reportWithClaude.detectedEcosystem, 'claude');
    assert.equal(reportWithClaude.missingWorkflow, false);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('project_analyzer - sanitizeQuery and techToKeyword normalize inputs', () => {
  assert.equal(sanitizeQuery('  hello <script> world! '), 'hello script world');
  assert.equal(techToKeyword('TypeScript (Node.js)'), 'typescript');
  assert.equal(techToKeyword('Model Context Protocol (MCP)'), 'mcp');
});

test('i18n - resolveLang resolves argv flags, env fallback, and default en', () => {
  assert.equal(resolveLang([], {}), 'en');
  assert.equal(resolveLang(['--help'], {}), 'en');
  assert.equal(resolveLang(['--lang', 'tr', '--help'], {}), 'tr');
  assert.equal(resolveLang(['--lang=tr', '--help'], {}), 'tr');
  assert.equal(resolveLang(['--lang', 'TR'], {}), 'tr');
  assert.equal(resolveLang(['--help'], { SAFE_SKILL_LANG: 'tr' }), 'tr');
  assert.equal(resolveLang(['--lang', 'en', '--help'], { SAFE_SKILL_LANG: 'tr' }), 'en');
  assert.equal(resolveLang(['--lang', 'fr'], {}), 'en');
});

test('i18n - stripLangFlag removes --lang <val> and --lang=<val>', () => {
  assert.deepEqual(stripLangFlag(['--lang', 'tr', '--help']), ['--help']);
  assert.deepEqual(stripLangFlag(['search', 'react', '--lang=tr']), ['search', 'react']);
  assert.deepEqual(stripLangFlag(['--lang', '--help']), ['--help']);
  assert.deepEqual(stripLangFlag(['scan', '.', '--json']), ['scan', '.', '--json']);
});

test('cli - --help defaults to English and supports --lang tr', async () => {
  const originalLog = console.log;
  let captured = '';
  console.log = (...args: unknown[]) => {
    captured += args.map(String).join(' ') + '\n';
  };

  try {
    const enCode = await main(['--help']);
    assert.equal(enCode, 0);
    assert.match(captured, /Usage:/);
    assert.match(captured, /OpenCode/);

    captured = '';
    const trCode = await main(['--lang', 'tr', '--help']);
    assert.equal(trCode, 0);
    assert.match(captured, /Kullanım:/);
    assert.match(captured, /OpenCode/);
  } finally {
    console.log = originalLog;
  }
});
