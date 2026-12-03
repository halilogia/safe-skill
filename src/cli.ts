import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {
  searchAnthropicSkills,
  getAnthropicSkill,
  downloadAnthropicSkillMd,
  type AnthropicSkillMeta
} from './anthropic_catalog.ts';
import { scanSkillDirectory, scanTextContent } from './security_scanner.ts';
import {
  generateSkillPassport,
  saveSkillPassport,
  loadSkillPassport,
  verifyPassportIntegrity
} from './skill_passport.ts';
import { runSkillDoctor } from './dependency_doctor.ts';
import {
  resolveTargetInstallPath,
  adaptContentForTarget,
  detectEcosystem,
  type AgentEcosystem
} from './ecosystem_targets.ts';
import {
  checkAllSkillsUpdates,
  checkSingleSkillUpdate,
  applySkillUpdate
} from './update_checker.ts';
import {
  runInteractiveMenu,
  askQuestion,
  type MenuItem
} from './interactive_tui.ts';
import {
  resolveLang,
  stripLangFlag,
  getMessages,
  type SupportedLang
} from './i18n.ts';
import { startMcpServer } from './mcp_server.ts';
import { matchUserIntent } from './intent_matcher.ts';
import { checkSecurityAdvisories, KNOWN_ADVISORIES } from './security_advisories.ts';
import { discoverWorkflows, querySkillsSh, WORKFLOW_DOMAINS } from './workflow_discovery.ts';
import { stageAndInstallSkill } from './install_service.ts';
import { searchHuggingFace } from './huggingface_search.ts';
import {
  detectTechnologies,
  matchSkills,
  analyzeProject,
  sanitizeQuery,
  techToKeyword,
  GLOBAL_SKILLS_DIR,
  type TechDetection,
  type DetectedTech,
  type SkillMatch,
  type MatchedSkill,
  type AnalysisReport
} from './project_analyzer.ts';

export {
  detectTechnologies,
  matchSkills,
  analyzeProject,
  sanitizeQuery,
  techToKeyword,
  type TechDetection,
  type DetectedTech,
  type SkillMatch,
  type MatchedSkill,
  type AnalysisReport
};

export async function searchInternetSkills(query: string, limit = 8): Promise<{ name: string; installs: number; cmd: string }[]> {
  const results = await querySkillsSh([query]);
  return results.slice(0, limit).map((s) => ({
    name: s.id,
    installs: s.installs || 0,
    cmd: s.installCmd
  }));
}

const INSTALL_NAME_RE = /^[A-Za-z0-9][\w.-]*$/;
const truncate = (s: string, n: number): string => (s.length > n ? s.slice(0, n - 1) + '…' : s);

function resolveSkillDir(targetArg?: string): string {
  if (!targetArg) return process.cwd();
  if (fs.existsSync(targetArg) && fs.statSync(targetArg).isDirectory()) {
    return path.resolve(targetArg);
  }
  const globalPath = path.join(GLOBAL_SKILLS_DIR, targetArg);
  if (fs.existsSync(globalPath) && fs.statSync(globalPath).isDirectory()) {
    return globalPath;
  }
  const claudePath = path.join(os.homedir(), '.claude', 'skills', targetArg);
  if (fs.existsSync(claudePath) && fs.statSync(claudePath).isDirectory()) {
    return claudePath;
  }
  return path.resolve(targetArg);
}

export async function cmdScan(rest: string[], lang: SupportedLang = 'en'): Promise<number> {
  const isJson = rest.includes('--json');
  const targetArg = rest.find((a) => !a.startsWith('-'));
  const target = resolveSkillDir(targetArg);
  const t = getMessages(lang).cli.scan;

  const result = scanSkillDirectory(target);

  if (isJson) {
    console.log(JSON.stringify({ target, ...result }, null, 2));
    return result.verdict === 'DANGEROUS' ? 1 : 0;
  }

  console.log(t.header);
  console.log(t.target(target));

  if (result.findings.length === 0) {
    console.log(`✔ ${result.summary}\n`);
    return 0;
  }

  const icon = result.verdict === 'DANGEROUS' ? '🛑' : '⚠️';
  console.log(`${icon} ${t.result(result.verdict, result.findings.length)}`);
  for (const f of result.findings) {
    const sevIcon = f.severity === 'CRITICAL' ? '🔴' : '🟡';
    console.log(`  ${sevIcon} [${f.severity}] ${f.category} (${f.file}:${f.line || '?'})`);
    console.log(`     └─ ${f.description}`);
    console.log(t.matchedCode(f.match.slice(0, 80)));
  }
  console.log('');
  return result.verdict === 'DANGEROUS' ? 1 : 0;
}

export async function cmdDoctor(rest: string[], lang: SupportedLang = 'en'): Promise<number> {
  const isJson = rest.includes('--json');
  const targetArg = rest.find((a) => !a.startsWith('-'));
  const target = targetArg ? resolveSkillDir(targetArg) : undefined;
  const report = runSkillDoctor(target);
  const t = getMessages(lang).cli.doctor;

  if (isJson) {
    console.log(JSON.stringify(report, null, 2));
    return report.status === 'READY' ? 0 : 1;
  }

  console.log(t.header);
  console.log(t.inspected(report.skillName));
  console.log(t.status(report.status));
  console.log(t.toolChecks);
  for (const c of report.checks) {
    const icon = c.installed ? '✔' : c.required ? '❌' : '⚪';
    const reqText = c.required ? t.required : t.optional;
    console.log(`  ${icon} ${c.tool.padEnd(8)} ${reqText.padEnd(16)} ${c.version || t.notInstalled}`);
    if (c.path && c.installed) console.log(t.path(c.path));
  }
  console.log(`\n${report.summary}\n`);
  return report.status === 'READY' ? 0 : 1;
}

export async function cmdPassport(rest: string[], lang: SupportedLang = 'en'): Promise<number> {
  const t = getMessages(lang).cli.passport;
  const name = rest[0];
  if (!name) {
    console.error(t.missingName);
    return 2;
  }
  const target = resolveSkillDir(name);
  console.log(t.header);
  console.log(t.dir(target));

  const passport = loadSkillPassport(target);
  if (!passport) {
    console.log(t.notFound);
    const newPassport = generateSkillPassport(target);
    saveSkillPassport(target, newPassport);
    console.log(t.created(path.join(target, 'passport.json')));
    console.log(t.sha256(newPassport.contentSha256));
    console.log(t.securityStatus(newPassport.securityVerdict));
    return 0;
  }

  const integrity = verifyPassportIntegrity(target);
  console.log(t.skill(passport.name, passport.version));
  console.log(t.source(passport.sourceUrl || t.local));
  console.log(t.commitSha(passport.commitSha || t.localSnapshot));
  console.log(t.contentSha256(passport.contentSha256));
  console.log(t.sealedAt(passport.verifiedAt));
  console.log(t.securityStatus(passport.securityVerdict).trimEnd());
  console.log(t.indexedFiles(passport.files.length));

  if (integrity.valid) {
    console.log(t.verified);
    return 0;
  } else {
    console.log(t.tampered(integrity.reason));
    return 1;
  }
}

export async function cmdSearch(rest: string[], lang: SupportedLang = 'en'): Promise<number> {
  const query = rest.join(' ').trim() || 'testing';
  const t = getMessages(lang).cli.search;
  console.log(t.header(query));

  const anthropicResults = searchAnthropicSkills(query);
  if (anthropicResults.length > 0) {
    console.log(t.anthropicHeader(anthropicResults.length));
    for (const s of anthropicResults) {
      const desc = lang === 'tr' ? s.descriptionTr : (s.descriptionEn || s.descriptionTr);
      console.log(`  📦 ${s.id} [${t.anthropicOfficial}] (${s.category})`);
      console.log(`     ${truncate(desc, 140)}`);
      console.log(t.source(s.githubUrl));
      console.log(t.installCmd(s.id));
    }
    console.log('');
  }

  const internetSkills = await searchInternetSkills(query, 6);
  if (internetSkills.length > 0) {
    console.log(t.communityHeader(internetSkills.length));
    for (const r of internetSkills) {
      console.log(`  🌐 ${r.name} (${t.downloads(r.installs.toLocaleString())})`);
      console.log(t.installLabel(r.cmd));
    }
    console.log('');
  }

  return 0;
}

export async function cmdCheck(rest: string[], lang: SupportedLang = 'en'): Promise<number> {
  let targetEco: AgentEcosystem | 'auto' = 'auto';
  let scope: 'global' | 'workspace' = 'global';
  const isJson = rest.includes('--json');
  const t = getMessages(lang).cli.check;

  for (let i = 0; i < rest.length; i++) {
    const a = rest[i];
    if (a === '--target' || a === '-t') {
      targetEco = rest[++i] as any;
    } else if (a === '--workspace') {
      scope = 'workspace';
    } else if (a === '--global') {
      scope = 'global';
    }
  }

  const resolvedTarget = resolveTargetInstallPath({
    ecosystem: targetEco,
    skillName: 'dummy',
    scope
  });

  const reports = await checkAllSkillsUpdates(resolvedTarget.skillsDir);

  if (isJson) {
    console.log(JSON.stringify({ ecosystem: resolvedTarget.ecosystem, skillsDir: resolvedTarget.skillsDir, reports }, null, 2));
    return reports.some((r) => r.status === 'TAMPERED') ? 1 : 0;
  }

  console.log(t.header);
  console.log(t.scannedDir(resolvedTarget.skillsDir, resolvedTarget.ecosystem.toUpperCase()));

  if (reports.length === 0) {
    console.log(t.noneFound);
    return 0;
  }

  let updatesCount = 0;
  for (const r of reports) {
    let icon = '✔';
    let label = t.upToDate;
    if (r.status === 'UPDATE_AVAILABLE') {
      icon = '⬆️';
      label = t.updateAvailable;
      updatesCount++;
    } else if (r.status === 'TAMPERED') {
      icon = '🛑';
      label = t.tampered;
    }

    console.log(`  ${icon} ${r.name.padEnd(24)} [${label}] (v${r.currentVersion})`);
    console.log(`     └─ ${r.details}`);
    if (r.status === 'UPDATE_AVAILABLE') {
      console.log(t.updateCmd(r.name, resolvedTarget.ecosystem));
    }
  }

  console.log(t.summary(reports.length, updatesCount));
  return 0;
}

export async function cmdUpdate(rest: string[], lang: SupportedLang = 'en'): Promise<number> {
  let name = '';
  let targetEco: AgentEcosystem | 'auto' = 'auto';
  let scope: 'global' | 'workspace' = 'global';
  let force = false;
  const t = getMessages(lang).cli.update;

  for (let i = 0; i < rest.length; i++) {
    const a = rest[i];
    if (a === '--target' || a === '-t') {
      targetEco = rest[++i] as any;
    } else if (a === '--force' || a === '-f') {
      force = true;
    } else if (a === '--workspace') {
      scope = 'workspace';
    } else if (a === '--global') {
      scope = 'global';
    } else if (!name && !a.startsWith('-')) {
      name = a;
    }
  }

  if (!name) {
    console.error(t.missingName);
    return 2;
  }

  const resolvedTarget = resolveTargetInstallPath({
    ecosystem: targetEco,
    skillName: name,
    scope
  });

  console.log(t.header(name));
  console.log(t.location(resolvedTarget.targetDir));

  const res = await applySkillUpdate(resolvedTarget.targetDir, undefined, { force });
  if (res.success) {
    console.log(`${res.message}\n`);
    return 0;
  } else {
    console.error(`\x1b[31m${res.message}\x1b[0m`);
    if (res.blockedReason) {
      console.error(t.details(res.blockedReason));
    }
    return 1;
  }
}

export async function cmdInstall(rest: string[], lang: SupportedLang = 'en'): Promise<number> {
  let name = '';
  let customName: string | undefined;
  let targetEco: AgentEcosystem | 'auto' = 'auto';
  let scope: 'global' | 'workspace' | null = null;
  let customPath: string | null = null;
  let force = false;
  let dryRun = false;
  const t = getMessages(lang).cli.install;

  for (let i = 0; i < rest.length; i++) {
    const a = rest[i];
    if (a === '--global' || a === '--workspace') {
      scope = a === '--global' ? 'global' : 'workspace';
    } else if (a === '--target' || a === '-t') {
      targetEco = rest[++i] as any;
    } else if (a === '--force' || a === '-f') {
      force = true;
    } else if (a === '--dry-run') {
      dryRun = true;
    } else if (a === '--name' || a === '-n') {
      customName = rest[++i];
    } else if (a === '--path') {
      customPath = rest[++i] ?? null;
    } else if (!name && !a.startsWith('-')) {
      name = a;
    }
  }

  if (!name || name.includes('..')) {
    console.error(t.invalidName);
    return 2;
  }

  const anthropicMeta = getAnthropicSkill(name);
  if (!anthropicMeta) {
    try {
      const res = await stageAndInstallSkill(name, {
        name: customName,
        target: targetEco,
        scope: scope ?? 'global',
        customPath,
        force,
        dryRun
      });

      if (res.blocked) {
        console.error(t.blockedTitle(res.skillName, res.scanResult.verdict));
        for (const f of res.scanResult.findings) {
          console.error(`  🔴 [${f.severity}] ${f.category} - ${f.description}`);
        }
        for (const a of res.advisoryResult.advisories) {
          console.error(`  🔴 [${a.id}] ${a.title} - ${a.description}`);
        }
        console.error(t.blockedFooter);
        return 1;
      }

      if (dryRun) {
        console.log(t.dryRunTitle(res.skillName));
        console.log(t.dryRunSource(res.sourceUrl, res.synthesized));
        console.log(t.gateLabel(res.scanResult.verdict));
        console.log(res.previewContent?.slice(0, 1200) || '');
        return 0;
      }

      console.log(t.installingTitle(res.skillName));
      console.log(t.sourceLabel(res.sourceUrl, res.synthesized));
      console.log(t.installedLabel(res.installedPath));
      console.log(t.passportSealed(res.passportSha256?.slice(0, 16) || ''));
      return 0;
    } catch (err) {
      console.error(t.errorPrefix((err as Error).message));
      return 1;
    }
  }

  const targetSkillName = anthropicMeta.id;
  if (!INSTALL_NAME_RE.test(targetSkillName)) {
    console.error(t.invalidNameFormat);
    return 2;
  }

  const resolvedTarget = resolveTargetInstallPath({
    ecosystem: targetEco,
    skillName: targetSkillName,
    scope,
    customPath
  });

  console.log(t.installingTitle(targetSkillName));
  console.log(t.targetEco(resolvedTarget.ecosystem.toUpperCase()));
  console.log(t.targetFile(resolvedTarget.targetFile));

  if (fs.existsSync(resolvedTarget.targetFile) && !force) {
    console.warn(t.alreadyExists(resolvedTarget.targetFile));
    console.warn(t.forceHint);
    return 1;
  }

  const rawContent = downloadAnthropicSkillMd(anthropicMeta);
  if (!rawContent) {
    console.error(t.downloadFailed(targetSkillName));
    return 1;
  }

  const finalContent = adaptContentForTarget(rawContent, resolvedTarget.ecosystem, targetSkillName);

  const advCheck = checkSecurityAdvisories(targetSkillName, finalContent);
  if (advCheck.blocked && !force) {
    console.error(t.advisoryBlocked(targetSkillName));
    for (const a of advCheck.advisories) {
      console.error(`  ${t.advisoryCritical} [${a.id}] ${a.title} - ${a.description}`);
    }
    console.error(t.advisoryStopped);
    return 1;
  }

  const scan = scanTextContent(finalContent, 'SKILL.md');
  if (scan.some((f) => f.severity === 'CRITICAL' || f.severity === 'HIGH') && !force) {
    console.error(t.scanBlocked(targetSkillName));
    for (const f of scan) {
      console.error(`  🔴 [${f.severity}] ${f.category} - ${f.description}`);
      console.error(t.scanMatch(f.match.slice(0, 80)));
    }
    console.error(t.scanCancelled);
    return 1;
  }

  fs.mkdirSync(resolvedTarget.targetDir, { recursive: true });
  fs.writeFileSync(resolvedTarget.targetFile, finalContent, 'utf8');

  const passport = generateSkillPassport(resolvedTarget.targetDir, {
    name: targetSkillName,
    sourceUrl: anthropicMeta.githubUrl
  });
  saveSkillPassport(resolvedTarget.targetDir, passport);

  console.log(t.completed(resolvedTarget.targetFile));
  console.log(t.passportSealed(passport.contentSha256.slice(0, 16)).trimEnd());

  const doctor = runSkillDoctor(resolvedTarget.targetDir);
  console.log(t.doctorStatus(doctor.summary));
  return 0;
}

export async function cmdAnalyze(
  targetArg: string = process.cwd(),
  lang: SupportedLang = 'en'
): Promise<number> {
  const report = analyzeProject(targetArg);
  const t = getMessages(lang).cli.analyze;

  console.log(t.header);
  console.log(t.dir(report.targetPath));
  console.log(t.detectedEco(report.detectedEcosystem.toUpperCase()));

  console.log(t.detectedTechs(report.technologies.length));
  if (report.technologies.length === 0) {
    console.log(t.noTechs);
  } else {
    for (const tech of report.technologies) {
      console.log(`  ✔ [${tech.category}] ${tech.technology} (${t.evidence(tech.evidence.join(', '))})`);
    }
  }

  console.log(t.recommendedSkills(report.matchedSkills.length));
  for (const s of report.matchedSkills) {
    const star = s.recommended ? t.recommendedTag : t.optionalTag;
    console.log(`  ${star} ${s.name} (${s.source})`);
    console.log(t.reason(s.reason));
    console.log(t.installCmd(s.name, report.detectedEcosystem));
  }

  if (report.missingWorkflow) {
    console.log(t.missingWorkflowWarn);
    console.log(t.missingWorkflowHint);
  } else {
    console.log(t.activeWorkflow);
  }
  console.log('');
  return 0;
}

export function startInteractiveCli(lang: SupportedLang = 'en'): Promise<void> {
  const m = getMessages(lang).menuItems;
  const items: MenuItem[] = [
    {
      key: '1',
      label: m.analyze.label,
      description: m.analyze.description,
      action: async () => { await cmdAnalyze(process.cwd(), lang); }
    },
    {
      key: '2',
      label: m.search.label,
      description: m.search.description,
      action: async () => {
        const q = await askQuestion(m.search.prompt);
        if (q) await cmdSearch([q], lang);
      }
    },
    {
      key: '3',
      label: m.scan.label,
      description: m.scan.description,
      action: async () => {
        const target = await askQuestion(m.scan.prompt);
        if (target) await cmdScan([target], lang);
      }
    },
    {
      key: '4',
      label: m.check.label,
      description: m.check.description,
      action: async () => { await cmdCheck([], lang); }
    },
    {
      key: '5',
      label: m.doctor.label,
      description: m.doctor.description,
      action: async () => { await cmdDoctor([], lang); }
    },
    {
      key: '6',
      label: m.install.label,
      description: m.install.description,
      action: async () => {
        const name = await askQuestion(m.install.promptName);
        const target = await askQuestion(m.install.promptTarget);
        if (name) {
          const args = [name];
          if (target) args.push('--target', target);
          await cmdInstall(args, lang);
        }
      }
    },
    {
      key: '7',
      label: m.discover.label,
      description: m.discover.description,
      action: async () => {
        const q = await askQuestion(m.discover.prompt);
        if (q) await cmdDiscover([q], lang);
      }
    },
    {
      key: '8',
      label: m.dataset.label,
      description: m.dataset.description,
      action: async () => {
        const q = await askQuestion(m.dataset.prompt);
        if (q) await cmdDataset([q], lang);
      }
    }
  ];

  return runInteractiveMenu(items, lang);
}

export async function cmdMatch(rest: string[], lang: SupportedLang = 'en'): Promise<number> {
  const t = getMessages(lang).cli.match;
  const query = rest.join(' ').trim();
  if (!query) {
    console.error(t.usage);
    return 1;
  }
  console.log(t.header(query));
  const matches = matchUserIntent(query, 5);
  if (matches.length === 0) {
    console.log(t.noneFound);
    return 0;
  }

  for (let i = 0; i < matches.length; i++) {
    const m = matches[i];
    const desc = lang === 'tr' ? (m.skill.descriptionTr || m.skill.descriptionEn) : (m.skill.descriptionEn || m.skill.descriptionTr);
    console.log(`  ${i + 1}. [SKILL] ${m.skill.name} (${t.scoreLabel(m.score)}) [${m.skill.category}]`);
    console.log(`     ${desc}`);
    console.log(t.reasonLabel(m.recommendedReason));
    console.log(t.installLabel(m.skill.name));
  }
  return 0;
}

export async function cmdAdvisories(rest: string[] = [], lang: SupportedLang = 'en'): Promise<number> {
  if (rest.includes('--json')) {
    console.log(JSON.stringify({ count: KNOWN_ADVISORIES.length, advisories: KNOWN_ADVISORIES }, null, 2));
    return 0;
  }

  const t = getMessages(lang).cli.advisories;
  console.log(t.header(KNOWN_ADVISORIES.length));
  for (const adv of KNOWN_ADVISORIES) {
    const tag = adv.severity === 'CRITICAL' ? t.criticalTag : t.warnTag;
    console.log(`  ${tag} [${adv.id}] ${adv.title} (${adv.severity})`);
    console.log(t.meta(adv.targetPattern, adv.type, adv.publishedAt));
    console.log(t.description(adv.description));
  }
  return 0;
}

export async function cmdDataset(rest: string[], lang: SupportedLang = 'en'): Promise<number> {
  const isJson = rest.includes('--json');
  const query = rest.filter((a) => !a.startsWith('-')).join(' ').trim() || 'pixel art';
  const results = await searchHuggingFace(query, { type: 'dataset', limit: 8 });
  const t = getMessages(lang).cli.dataset;

  if (isJson) {
    console.log(JSON.stringify({ query, count: results.length, results }, null, 2));
    return 0;
  }

  console.log(t.header(query));
  if (results.length === 0) {
    console.log(t.noneFound);
    return 0;
  }

  for (const r of results) {
    console.log(`  📦 ${r.id} (${t.stats(r.downloads.toLocaleString(), r.likes)})`);
    if (r.description) console.log(`     ${truncate(r.description.replace(/\n/g, ' '), 120)}`);
    console.log(t.link(r.url));
  }
  return 0;
}

export async function cmdDiscover(rest: string[], lang: SupportedLang = 'en'): Promise<number> {
  let domain: string | undefined;
  let limit = 12;
  let isJson = false;
  let installTop = false;
  let targetEco: AgentEcosystem | 'auto' = 'auto';
  const queryParts: string[] = [];
  const t = getMessages(lang).cli.discover;

  for (let i = 0; i < rest.length; i++) {
    const a = rest[i];
    if (a === '--domain' || a === '-d') {
      domain = rest[++i];
    } else if (a === '--limit' || a === '-l') {
      limit = Math.max(1, Number(rest[++i]) || 12);
    } else if (a === '--target' || a === '-t') {
      targetEco = rest[++i] as AgentEcosystem;
    } else if (a === '--install-top') {
      installTop = true;
    } else if (a === '--json') {
      isJson = true;
    } else if (!a.startsWith('-')) {
      queryParts.push(a);
    }
  }

  const query = queryParts.join(' ').trim();
  if (!query && !domain) {
    console.error(t.usage(Object.keys(WORKFLOW_DOMAINS).join('|')));
    return 2;
  }

  const { queries, results } = await discoverWorkflows(query, { domain, limit });

  if (isJson) {
    console.log(JSON.stringify({ domain, queries, count: results.length, results }, null, 2));
    return 0;
  }

  console.log(t.header);
  console.log(t.queries(queries.join(' · '), results.length));

  if (results.length === 0) {
    console.log(t.noneFound);
    return 0;
  }

  for (let i = 0; i < results.length; i++) {
    const r = results[i];
    console.log(`  ${i + 1}. [${t.kinds[r.kind] || r.kind}] ${r.title} (${t.popularityScore(r.popularityLabel, r.score)})`);
    console.log(`     ${truncate(r.description.replace(/\s+/g, ' '), 120)}`);
    console.log(`     🔗 ${r.url}`);
    console.log(t.installCmd(r.installCmd));
  }

  if (installTop && results.length > 0) {
    console.log(t.installingTop(results[0].id));
    return cmdInstall([results[0].id, '--target', targetEco], lang);
  }

  return 0;
}

export async function main(argv = process.argv.slice(2)): Promise<number> {
  const lang = resolveLang(argv);
  const cleanArgv = stripLangFlag(argv);
  const arg = cleanArgv[0];
  const rest = cleanArgv.slice(1);
  const messages = getMessages(lang);

  if (arg === undefined) {
    if (process.stdin.isTTY) {
      await startInteractiveCli(lang);
      return 0;
    }
    return cmdAnalyze(process.cwd(), lang);
  }

  if (arg === '--help' || arg === '-h' || arg === 'help') {
    console.log(messages.usage);
    return 0;
  }

  if (arg === 'menu' || arg === 'interactive') {
    await startInteractiveCli(lang);
    return 0;
  }

  if (arg === 'search') return cmdSearch(rest, lang);
  if (arg === 'discover' || arg === 'scout' || arg === 'radar') return cmdDiscover(rest, lang);
  if (arg === 'dataset' || arg === 'hf') return cmdDataset(rest, lang);
  if (arg === 'match' || arg === 'suggest') return cmdMatch(rest, lang);
  if (arg === 'advisories' || arg === 'advisory') return cmdAdvisories(rest, lang);
  if (arg === 'mcp' || arg === '--mcp') {
    startMcpServer();
    return 0;
  }
  if (arg === 'scan') return cmdScan(rest, lang);
  if (arg === 'doctor') return cmdDoctor(rest, lang);
  if (arg === 'passport') return cmdPassport(rest, lang);
  if (arg === 'check') return cmdCheck(rest, lang);
  if (arg === 'update') return cmdUpdate(rest, lang);
  if (arg === 'install') return cmdInstall(rest, lang);

  let isDir = false;
  try {
    isDir = fs.statSync(arg).isDirectory();
  } catch {}
  if (isDir) {
    return cmdAnalyze(arg, lang);
  }

  console.error(messages.cli.unknownCommand(arg));
  console.log(messages.usage);
  return 1;
}

if (process.argv[1] && process.argv[1].endsWith('cli.ts')) {
  main().then((code) => {
    if (typeof code === 'number' && code !== 0) process.exit(code);
  }).catch((err) => {
    console.error('Fatal error:', err);
    process.exit(1);
  });
}

