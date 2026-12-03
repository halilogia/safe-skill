import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {
  resolveTargetInstallPath,
  detectEcosystem,
  type AgentEcosystem
} from './ecosystem_targets.ts';

export interface TechDetection {
  technology: string;
  category: string;
  evidence: string[];
}

export type DetectedTech = TechDetection;

export interface SkillMatch {
  name: string;
  source: 'global' | 'builtin' | 'plugin' | 'workspace';
  path: string;
  reason: string;
  recommended: boolean;
}

export type MatchedSkill = SkillMatch;

export interface AnalysisReport {
  targetPath: string;
  technologies: TechDetection[];
  matchedSkills: SkillMatch[];
  missingWorkflow: boolean;
  detectedEcosystem: AgentEcosystem;
}

export const GLOBAL_SKILLS_DIR = path.join(os.homedir(), '.gemini', 'config', 'skills');

const ALL_ECOSYSTEMS: AgentEcosystem[] = [
  'antigravity',
  'claude',
  'cursor',
  'windsurf',
  'copilot',
  'codex',
  'opencode'
];

function checkPackageJsonForMcp(targetDir: string): boolean {
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(targetDir, 'package.json'), 'utf8'));
    return !!(pkg.dependencies?.['@modelcontextprotocol/sdk'] || pkg.devDependencies?.['@modelcontextprotocol/sdk']);
  } catch {
    return false;
  }
}

export function detectTechnologies(targetDir: string): TechDetection[] {
  const detections: TechDetection[] = [];
  const check = (fileName: string): boolean => fs.existsSync(path.join(targetDir, fileName));

  // Node & TypeScript
  const hasPackageJson = check('package.json');
  const hasTsConfig = check('tsconfig.json');
  if (hasPackageJson || hasTsConfig) {
    const evidence: string[] = [];
    if (hasPackageJson) evidence.push('package.json');
    if (hasTsConfig) evidence.push('tsconfig.json');

    let isTs = hasTsConfig;
    let hasZod = false;

    if (hasPackageJson) {
      try {
        const pkg = JSON.parse(fs.readFileSync(path.join(targetDir, 'package.json'), 'utf8'));
        if (pkg.dependencies?.typescript || pkg.devDependencies?.typescript) isTs = true;
        if (pkg.dependencies?.zod || pkg.devDependencies?.zod) hasZod = true;
      } catch {}
    }

    detections.push({
      technology: isTs ? 'TypeScript (Node.js)' : 'JavaScript (Node.js)',
      category: 'Runtime / Dil',
      evidence
    });

    if (hasZod) {
      detections.push({
        technology: 'Zod Runtime Validator',
        category: 'Doğrulama & Şema',
        evidence: ['package.json: dependencies.zod']
      });
    }
  }

  // Python
  if (check('pyproject.toml') || check('requirements.txt') || check('setup.py')) {
    const evidence = ['pyproject.toml', 'requirements.txt', 'setup.py'].filter(check);
    detections.push({
      technology: 'Python',
      category: 'Runtime / Dil',
      evidence
    });
  }

  // Godot Engine
  if (check('project.godot')) {
    detections.push({
      technology: 'Godot Engine',
      category: 'Oyun Motoru',
      evidence: ['project.godot']
    });
  }

  // Rust
  if (check('Cargo.toml')) {
    detections.push({
      technology: 'Rust',
      category: 'Sistem Dili',
      evidence: ['Cargo.toml']
    });
  }

  // Android
  if (check('build.gradle') || check('build.gradle.kts') || check('AndroidManifest.xml')) {
    const evidence = ['build.gradle', 'build.gradle.kts', 'AndroidManifest.xml'].filter(check);
    detections.push({
      technology: 'Android SDK / Gradle',
      category: 'Mobil',
      evidence
    });
  }

  // Git Repository
  if (check('.git')) {
    detections.push({
      technology: 'Git Versiyon Kontrolü',
      category: 'VCS',
      evidence: ['.git/']
    });
  }

  // MCP Entegrasyonu
  if (check('mcp_config.json') || (hasPackageJson && checkPackageJsonForMcp(targetDir))) {
    detections.push({
      technology: 'Model Context Protocol (MCP)',
      category: 'Ajan Protokolü',
      evidence: ['mcp_config.json veya @modelcontextprotocol/sdk']
    });
  }

  return detections;
}

export function matchSkills(targetDir: string, techs: TechDetection[]): SkillMatch[] {
  const matches: SkillMatch[] = [];
  const techNames = techs.map((t) => t.technology.toLowerCase());

  if (techNames.some((t) => t.includes('git'))) {
    matches.push({
      name: 'safe-git',
      source: 'global',
      path: path.join(GLOBAL_SKILLS_DIR, 'safe-git', 'SKILL.md'),
      reason: 'Git reposunda yıkıcı olmayan (non-destructive) güvenli Git akışını sağlar.',
      recommended: true
    });
  }

  const hasReadme = fs.existsSync(path.join(targetDir, 'README.md'));
  const hasArch = fs.existsSync(path.join(targetDir, 'ARCHITECTURE.md'));
  if (!hasReadme || !hasArch) {
    matches.push({
      name: 'core-docs',
      source: 'global',
      path: path.join(GLOBAL_SKILLS_DIR, 'core-docs', 'SKILL.md'),
      reason: 'Eksik olan 8 temel mimari dokümanı ve Zod/TypeScript standartlarını kurar.',
      recommended: true
    });
  }

  if (techNames.length > 0) {
    matches.push({
      name: 'chatgpt-redteam',
      source: 'global',
      path: path.join(GLOBAL_SKILLS_DIR, 'chatgpt-redteam', 'SKILL.md'),
      reason: 'Kod değişikliklerini yerel ChatGPT Web (High reasoning) ile otonom denetler.',
      recommended: true
    });
  }

  matches.push({
    name: 'verification-efficiency',
    source: 'global',
    path: path.join(GLOBAL_SKILLS_DIR, 'verification-efficiency', 'SKILL.md'),
    reason: 'Gereksiz disk taramalarını önler ve tek seferlik hızlı doğrulamayı zorunlu kılar.',
    recommended: false
  });

  if (techNames.some((t) => t.includes('godot') || t.includes('mobil'))) {
    matches.push({
      name: 'windows-gui-launcher',
      source: 'global',
      path: path.join(GLOBAL_SKILLS_DIR, 'windows-gui-launcher', 'SKILL.md'),
      reason: 'Pencereleri fiziksel monitöre (WinSta0\\Default) taşır.',
      recommended: true
    });
  }

  if (techNames.some((t) => t.includes('mcp'))) {
    matches.push({
      name: 'mcp-builder',
      source: 'global',
      path: path.join(GLOBAL_SKILLS_DIR, 'mcp-builder', 'SKILL.md'),
      reason: 'Anthropic Resmi: MCP stdio/SSE sunucuları ve araç şemaları geliştirme standardı.',
      recommended: true
    });
  }

  if (techNames.some((t) => t.includes('typescript') || t.includes('javascript'))) {
    matches.push({
      name: 'frontend-design',
      source: 'global',
      path: path.join(GLOBAL_SKILLS_DIR, 'frontend-design', 'SKILL.md'),
      reason: 'Anthropic Resmi: Üretim kalitesinde UI/UX tasarımı, tipografi ve modern CSS rehberliği.',
      recommended: false
    });
  }

  return matches;
}

export function analyzeProject(targetDir: string): AnalysisReport {
  const resolved = path.resolve(targetDir);
  const techs = detectTechnologies(resolved);
  const matches = matchSkills(resolved, techs);
  const eco = detectEcosystem(resolved);

  const workflowDirs = new Set<string>([
    ...ALL_ECOSYSTEMS.map((ecosystem) =>
      resolveTargetInstallPath({
        ecosystem,
        skillName: '_probe',
        scope: 'workspace',
        cwd: resolved
      }).skillsDir
    ),
    path.join(resolved, '.agent', 'skills')
  ]);

  const hasWorkflow = Array.from(workflowDirs).some((dir) => {
    try {
      return fs.existsSync(dir) && fs.readdirSync(dir).length > 0;
    } catch {
      return false;
    }
  });

  return {
    targetPath: resolved,
    technologies: techs,
    matchedSkills: matches,
    missingWorkflow: !hasWorkflow,
    detectedEcosystem: eco
  };
}

export function sanitizeQuery(q: string): string {
  return q.replace(/[^\p{L}\p{N} _.@\/-]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 100);
}

export function techToKeyword(tech: string): string {
  const map: [RegExp, string][] = [
    [/typescript/i, 'typescript'],
    [/javascript/i, 'javascript'],
    [/zod/i, 'zod'],
    [/python/i, 'python'],
    [/godot/i, 'godot'],
    [/rust/i, 'rust'],
    [/android/i, 'android'],
    [/git/i, 'git'],
    [/mcp|model context/i, 'mcp']
  ];
  for (const [re, kw] of map) if (re.test(tech)) return kw;
  return sanitizeQuery(tech.split(' ')[0]).toLowerCase();
}
