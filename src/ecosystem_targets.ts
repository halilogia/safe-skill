import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

export type AgentEcosystem = 'claude' | 'antigravity' | 'cursor' | 'windsurf' | 'copilot' | 'codex' | 'opencode';

export interface TargetResolution {
  ecosystem: AgentEcosystem;
  scope: 'global' | 'workspace';
  skillsDir: string;
  targetDir: string;
  targetFile: string;
  isCursorRule: boolean;
}

/**
 * Mevcut proje dizinindeki ajan yapılandırma izlerini inceler ve varsayılan hedefi belirler.
 */
export function detectEcosystem(cwd: string = process.cwd()): AgentEcosystem {
  if (fs.existsSync(path.join(cwd, '.claude')) || fs.existsSync(path.join(cwd, 'CLAUDE.md'))) {
    return 'claude';
  }
  if (fs.existsSync(path.join(cwd, '.cursor'))) {
    return 'cursor';
  }
  if (fs.existsSync(path.join(cwd, '.windsurf')) || fs.existsSync(path.join(cwd, '.windsurfrules'))) {
    return 'windsurf';
  }
  if (
    fs.existsSync(path.join(cwd, '.github', 'copilot-instructions.md')) ||
    fs.existsSync(path.join(cwd, '.github', 'instructions'))
  ) {
    return 'copilot';
  }
  if (fs.existsSync(path.join(cwd, '.codex')) || fs.existsSync(path.join(cwd, 'AGENTS.md'))) {
    return 'codex';
  }
  if (fs.existsSync(path.join(cwd, '.opencode'))) {
    return 'opencode';
  }
  if (fs.existsSync(path.join(cwd, '.gemini')) || fs.existsSync(path.join(cwd, '.agent'))) {
    return 'antigravity';
  }
  return 'antigravity';
}

/**
 * Verilen hedef ajan ve kapsama göre kurulum dizinini ve hedef dosya yolunu belirler.
 */
export function resolveTargetInstallPath(options: {
  ecosystem?: AgentEcosystem | 'auto';
  skillName: string;
  scope?: 'global' | 'workspace' | null;
  customPath?: string | null;
  cwd?: string;
}): TargetResolution {
  const cwd = options.cwd ? path.resolve(options.cwd) : process.cwd();
  const home = os.homedir();
  const rawEco = options.ecosystem && options.ecosystem !== 'auto' ? options.ecosystem : detectEcosystem(cwd);
  const ecosystem: AgentEcosystem = rawEco;
  const scope: 'global' | 'workspace' = options.scope ?? (options.customPath ? 'workspace' : 'global');
  const skillName = options.skillName;

  if (options.customPath) {
    const customDir = path.resolve(options.customPath);
    return {
      ecosystem,
      scope,
      skillsDir: customDir,
      targetDir: path.join(customDir, skillName),
      targetFile: path.join(customDir, skillName, 'SKILL.md'),
      isCursorRule: false
    };
  }

  if (ecosystem === 'claude') {
    const skillsDir = scope === 'workspace'
      ? path.join(cwd, '.claude', 'skills')
      : path.join(home, '.claude', 'skills');
    return {
      ecosystem: 'claude',
      scope,
      skillsDir,
      targetDir: path.join(skillsDir, skillName),
      targetFile: path.join(skillsDir, skillName, 'SKILL.md'),
      isCursorRule: false
    };
  }

  if (ecosystem === 'cursor') {
    const rulesDir = scope === 'workspace'
      ? path.join(cwd, '.cursor', 'rules')
      : path.join(home, '.cursor', 'rules');
    return {
      ecosystem: 'cursor',
      scope,
      skillsDir: rulesDir,
      targetDir: rulesDir,
      targetFile: path.join(rulesDir, `${skillName}.mdc`),
      isCursorRule: true
    };
  }

  if (ecosystem === 'windsurf') {
    const rulesDir = scope === 'workspace'
      ? path.join(cwd, '.windsurf', 'rules')
      : path.join(home, '.codeium', 'windsurf', 'memories');
    return {
      ecosystem: 'windsurf',
      scope,
      skillsDir: rulesDir,
      targetDir: rulesDir,
      targetFile: path.join(rulesDir, `${skillName}.md`),
      isCursorRule: false
    };
  }

  if (ecosystem === 'copilot') {
    const instrDir = scope === 'workspace'
      ? path.join(cwd, '.github', 'instructions')
      : path.join(home, '.copilot', 'instructions');
    return {
      ecosystem: 'copilot',
      scope,
      skillsDir: instrDir,
      targetDir: instrDir,
      targetFile: path.join(instrDir, `${skillName}.instructions.md`),
      isCursorRule: false
    };
  }

  if (ecosystem === 'codex') {
    const skillsDir = scope === 'workspace'
      ? path.join(cwd, '.codex', 'skills')
      : path.join(home, '.codex', 'skills');
    return {
      ecosystem: 'codex',
      scope,
      skillsDir,
      targetDir: path.join(skillsDir, skillName),
      targetFile: path.join(skillsDir, skillName, 'SKILL.md'),
      isCursorRule: false
    };
  }

  if (ecosystem === 'opencode') {
    const skillsDir = scope === 'workspace'
      ? path.join(cwd, '.opencode', 'skills')
      : path.join(home, '.opencode', 'skills');
    return {
      ecosystem: 'opencode',
      scope,
      skillsDir,
      targetDir: path.join(skillsDir, skillName),
      targetFile: path.join(skillsDir, skillName, 'SKILL.md'),
      isCursorRule: false
    };
  }

  // Antigravity (Varsayılan)
  const skillsDir = scope === 'workspace'
    ? path.join(cwd, '.gemini', 'skills')
    : path.join(home, '.gemini', 'config', 'skills');

  return {
    ecosystem: 'antigravity',
    scope,
    skillsDir,
    targetDir: path.join(skillsDir, skillName),
    targetFile: path.join(skillsDir, skillName, 'SKILL.md'),
    isCursorRule: false
  };
}

/**
 * İndirilen markdown içeriğini hedef ajana (Cursor .mdc veya standart SKILL.md) uyarlar.
 */
export function adaptContentForTarget(content: string, ecosystem: AgentEcosystem, skillName: string): string {
  if (ecosystem !== 'cursor' && ecosystem !== 'copilot') {
    return content;
  }

  const fmMatch = content.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!fmMatch) {
    if (ecosystem === 'copilot') {
      return `---\napplyTo: "**"\ndescription: ${skillName} skill instructions\n---\n\n${content}`;
    }
    return `---\ndescription: ${skillName} skill instructions\nglobs: "*"\nalwaysApply: false\n---\n\n${content}`;
  }

  const existingFm = fmMatch[1];
  const body = fmMatch[2];

  let desc = `${skillName} skill instructions`;
  const descMatch = existingFm.match(/description:\s*(.+)/);
  if (descMatch) {
    desc = descMatch[1].trim();
  }

  const newFm = ecosystem === 'copilot'
    ? ['---', 'applyTo: "**"', `description: ${desc}`, '---'].join('\n')
    : ['---', `description: ${desc}`, 'globs: "*"', 'alwaysApply: false', '---'].join('\n');

  return `${newFm}\n\n${body}`;
}
