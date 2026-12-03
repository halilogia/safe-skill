import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { scanSkillDirectory, type ScanResult } from './security_scanner.ts';
import { checkSecurityAdvisories, type AdvisoryCheckResult } from './security_advisories.ts';
import {
  resolveTargetInstallPath,
  adaptContentForTarget,
  detectEcosystem,
  type AgentEcosystem
} from './ecosystem_targets.ts';
import { generateSkillPassport, saveSkillPassport } from './skill_passport.ts';
import { fetchOrSynthesizeSkill, type SynthesizedSkill } from './workflow_discovery.ts';

export interface StageInstallOptions {
  name?: string;
  target?: AgentEcosystem | 'auto';
  scope?: 'global' | 'workspace';
  customPath?: string | null;
  force?: boolean;
  dryRun?: boolean;
  cwd?: string;
}

export interface StageInstallResult {
  ok: boolean;
  blocked: boolean;
  skillName: string;
  sourceUrl: string;
  synthesized: boolean;
  scanResult: ScanResult;
  advisoryResult: AdvisoryCheckResult;
  installedPath?: string;
  passportSha256?: string;
  previewContent?: string;
  error?: string;
}

export type InstallRemoteResult = StageInstallResult;

function writeAndSealSkill(
  fetched: SynthesizedSkill,
  options: StageInstallOptions
): { installedPath: string; passportSha256: string } {
  const targetEco =
    options.target && options.target !== 'auto'
      ? options.target
      : detectEcosystem(options.cwd || process.cwd());

  const resolved = resolveTargetInstallPath({
    ecosystem: targetEco,
    skillName: fetched.skillName,
    scope: options.scope ?? 'global',
    customPath: options.customPath ?? null,
    cwd: options.cwd
  });

  const adapted = adaptContentForTarget(fetched.content, resolved.ecosystem, fetched.skillName);
  fs.mkdirSync(resolved.targetDir, { recursive: true });
  fs.writeFileSync(resolved.targetFile, adapted, 'utf8');

  const passport = generateSkillPassport(resolved.targetDir, {
    name: fetched.skillName,
    sourceUrl: fetched.sourceUrl
  });
  saveSkillPassport(resolved.targetDir, passport);

  return {
    installedPath: resolved.targetFile,
    passportSha256: passport.contentSha256
  };
}

/**
 * Stages remote/synthesized skill, runs S0/S1 security gate & advisories, and installs with SHA-256 passport.
 */
export async function stageAndInstallSkill(
  identifierOrUrl: string,
  options: StageInstallOptions = {}
): Promise<StageInstallResult> {
  const fetched = await fetchOrSynthesizeSkill(identifierOrUrl, options.name);
  const stageDir = fs.mkdtempSync(path.join(os.tmpdir(), `safe-skill-stage-${fetched.skillName}-`));

  try {
    fs.writeFileSync(path.join(stageDir, 'SKILL.md'), fetched.content, 'utf8');
    const scanResult = scanSkillDirectory(stageDir);
    const advisoryResult = checkSecurityAdvisories(identifierOrUrl, fetched.content);
    const blocked = (!scanResult.ok || advisoryResult.blocked) && !options.force;

    if (blocked) {
      return {
        ok: false,
        blocked: true,
        skillName: fetched.skillName,
        sourceUrl: fetched.sourceUrl,
        synthesized: fetched.synthesized,
        scanResult,
        advisoryResult
      };
    }

    if (options.dryRun) {
      return {
        ok: true,
        blocked: false,
        skillName: fetched.skillName,
        sourceUrl: fetched.sourceUrl,
        synthesized: fetched.synthesized,
        scanResult,
        advisoryResult,
        previewContent: fetched.content
      };
    }

    const { installedPath, passportSha256 } = writeAndSealSkill(fetched, options);

    return {
      ok: true,
      blocked: false,
      skillName: fetched.skillName,
      sourceUrl: fetched.sourceUrl,
      synthesized: fetched.synthesized,
      scanResult,
      advisoryResult,
      installedPath,
      passportSha256
    };
  } finally {
    try {
      fs.rmSync(stageDir, { recursive: true, force: true });
    } catch (err) {
      process.stderr.write(`[safe-skill] Geçici dizin temizlenemedi: ${(err as Error).message}\n`);
    }
  }
}
