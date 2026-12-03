import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveTargetInstallPath, adaptContentForTarget, detectEcosystem } from '../src/ecosystem_targets.ts';

test('ecosystem_targets - path resolution', () => {
  const claudeRes = resolveTargetInstallPath({
    ecosystem: 'claude',
    skillName: 'safe-git',
    scope: 'workspace',
    cwd: 'C:/mock/project'
  });
  assert.equal(claudeRes.ecosystem, 'claude');
  assert.match(claudeRes.targetFile, /\.claude[\\\/]skills[\\\/]safe-git[\\\/]SKILL\.md$/);
  assert.equal(claudeRes.isCursorRule, false);

  const cursorRes = resolveTargetInstallPath({
    ecosystem: 'cursor',
    skillName: 'safe-git',
    scope: 'workspace',
    cwd: 'C:/mock/project'
  });
  assert.equal(cursorRes.ecosystem, 'cursor');
  assert.match(cursorRes.targetFile, /\.cursor[\\\/]rules[\\\/]safe-git\.mdc$/);
  assert.equal(cursorRes.isCursorRule, true);

  const agyRes = resolveTargetInstallPath({
    ecosystem: 'antigravity',
    skillName: 'safe-git',
    scope: 'workspace',
    cwd: 'C:/mock/project'
  });
  assert.equal(agyRes.ecosystem, 'antigravity');
  assert.match(agyRes.targetFile, /\.gemini[\\\/]skills[\\\/]safe-git[\\\/]SKILL\.md$/);

  const windsurfRes = resolveTargetInstallPath({
    ecosystem: 'windsurf',
    skillName: 'safe-git',
    scope: 'workspace',
    cwd: 'C:/mock/project'
  });
  assert.equal(windsurfRes.ecosystem, 'windsurf');
  assert.match(windsurfRes.targetFile, /\.windsurf[\\\/]rules[\\\/]safe-git\.md$/);

  const copilotRes = resolveTargetInstallPath({
    ecosystem: 'copilot',
    skillName: 'safe-git',
    scope: 'workspace',
    cwd: 'C:/mock/project'
  });
  assert.equal(copilotRes.ecosystem, 'copilot');
  assert.match(copilotRes.targetFile, /\.github[\\\/]instructions[\\\/]safe-git\.instructions\.md$/);

  const codexRes = resolveTargetInstallPath({
    ecosystem: 'codex',
    skillName: 'safe-git',
    scope: 'workspace',
    cwd: 'C:/mock/project'
  });
  assert.equal(codexRes.ecosystem, 'codex');
  assert.match(codexRes.targetFile, /\.codex[\\\/]skills[\\\/]safe-git[\\\/]SKILL\.md$/);

  const opencodeRes = resolveTargetInstallPath({
    ecosystem: 'opencode',
    skillName: 'safe-git',
    scope: 'workspace',
    cwd: 'C:/mock/project'
  });
  assert.equal(opencodeRes.ecosystem, 'opencode');
  assert.match(opencodeRes.targetFile, /\.opencode[\\\/]skills[\\\/]safe-git[\\\/]SKILL\.md$/);
  assert.equal(opencodeRes.isCursorRule, false);
});

test('ecosystem_targets - adaptContentForTarget for cursor .mdc', () => {
  const original = `---
name: sample-skill
description: Performs safe git operations
---

# Instruction
Always be safe.`;

  const cursorAdapted = adaptContentForTarget(original, 'cursor', 'sample-skill');
  assert.ok(cursorAdapted.includes('description: Performs safe git operations'));
  assert.ok(cursorAdapted.includes('globs: "*"'));
  assert.ok(cursorAdapted.includes('alwaysApply: false'));
  assert.ok(cursorAdapted.includes('# Instruction'));

  const claudeAdapted = adaptContentForTarget(original, 'claude', 'sample-skill');
  assert.equal(claudeAdapted, original);

  const opencodeAdapted = adaptContentForTarget(original, 'opencode', 'sample-skill');
  assert.equal(opencodeAdapted, original);
});
