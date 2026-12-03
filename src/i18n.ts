export type SupportedLang = 'en' | 'tr';

function normalizeLang(value: string | undefined): SupportedLang | null {
  if (!value) return null;
  const lower = value.trim().toLowerCase();
  if (lower === 'en' || lower === 'tr') return lower;
  return null;
}

export function resolveLang(
  argv: string[],
  env: Record<string, string | undefined> = process.env
): SupportedLang {
  let fromArgv: SupportedLang | null = null;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg.startsWith('--lang=')) {
      const parsed = normalizeLang(arg.slice('--lang='.length));
      if (parsed) fromArgv = parsed;
    } else if (arg === '--lang' && i + 1 < argv.length) {
      const parsed = normalizeLang(argv[i + 1]);
      if (parsed) fromArgv = parsed;
    }
  }

  if (fromArgv) return fromArgv;

  const fromEnv = normalizeLang(env.SAFE_SKILL_LANG);
  if (fromEnv) return fromEnv;

  return 'en';
}

export function stripLangFlag(argv: string[]): string[] {
  const result: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg.startsWith('--lang=')) {
      continue;
    }
    if (arg === '--lang') {
      if (i + 1 < argv.length && !argv[i + 1].startsWith('-')) {
        i++;
      }
      continue;
    }
    result.push(arg);
  }
  return result;
}

export interface I18nMessages {
  usage: string;
  banner: {
    subtitle: string;
  };
  menu: {
    header: string;
    prompt: (count: number) => string;
    goodbye: string;
    starting: (label: string) => string;
    invalidChoice: (choice: string) => string;
  };
  menuItems: {
    analyze: { label: string; description: string };
    search: { label: string; description: string; prompt: string };
    scan: { label: string; description: string; prompt: string };
    check: { label: string; description: string };
    doctor: { label: string; description: string };
    install: { label: string; description: string; promptName: string; promptTarget: string };
    discover: { label: string; description: string; prompt: string };
    dataset: { label: string; description: string; prompt: string };
  };
  cli: {
    unknownCommand: (arg: string) => string;
    scan: {
      header: string;
      target: (target: string) => string;
      result: (verdict: string, count: number) => string;
      matchedCode: (code: string) => string;
    };
    doctor: {
      header: string;
      inspected: (name: string) => string;
      status: (status: string) => string;
      toolChecks: string;
      required: string;
      optional: string;
      notInstalled: string;
      path: (p: string) => string;
    };
    passport: {
      missingName: string;
      header: string;
      dir: (target: string) => string;
      notFound: string;
      created: (filePath: string) => string;
      sha256: (hash: string) => string;
      securityStatus: (verdict: string) => string;
      skill: (name: string, version: string) => string;
      source: (src: string) => string;
      local: string;
      commitSha: (sha: string) => string;
      localSnapshot: string;
      contentSha256: (hash: string) => string;
      sealedAt: (date: string) => string;
      indexedFiles: (count: number) => string;
      verified: string;
      tampered: (reason?: string) => string;
    };
    search: {
      header: (query: string) => string;
      anthropicHeader: (count: number) => string;
      anthropicOfficial: string;
      source: (url: string) => string;
      installCmd: (id: string) => string;
      communityHeader: (count: number) => string;
      downloads: (count: string) => string;
      installLabel: (cmd: string) => string;
    };
    check: {
      header: string;
      scannedDir: (dir: string, eco: string) => string;
      noneFound: string;
      upToDate: string;
      updateAvailable: string;
      tampered: string;
      updateCmd: (name: string, eco: string) => string;
      summary: (total: number, updates: number) => string;
    };
    update: {
      missingName: string;
      header: (name: string) => string;
      location: (dir: string) => string;
      details: (reason: string) => string;
    };
    install: {
      invalidName: string;
      blockedTitle: (name: string, verdict: string) => string;
      blockedFooter: string;
      dryRunTitle: (name: string) => string;
      dryRunSource: (url: string, synthesized: boolean) => string;
      gateLabel: (verdict: string) => string;
      installingTitle: (name: string) => string;
      sourceLabel: (url: string, synthesized: boolean) => string;
      installedLabel: (filePath: string) => string;
      passportSealed: (hashPrefix: string) => string;
      errorPrefix: (msg: string) => string;
      invalidNameFormat: string;
      targetEco: (eco: string) => string;
      targetFile: (filePath: string) => string;
      alreadyExists: (filePath: string) => string;
      forceHint: string;
      downloadFailed: (name: string) => string;
      advisoryBlocked: (name: string) => string;
      advisoryCritical: string;
      advisoryStopped: string;
      scanBlocked: (name: string) => string;
      scanMatch: (match: string) => string;
      scanCancelled: string;
      completed: (filePath: string) => string;
      doctorStatus: (summary: string) => string;
    };
    analyze: {
      header: string;
      dir: (targetPath: string) => string;
      detectedEco: (eco: string) => string;
      detectedTechs: (count: number) => string;
      noTechs: string;
      evidence: (ev: string) => string;
      recommendedSkills: (count: number) => string;
      recommendedTag: string;
      optionalTag: string;
      reason: (r: string) => string;
      installCmd: (name: string, eco: string) => string;
      missingWorkflowWarn: string;
      missingWorkflowHint: string;
      activeWorkflow: string;
    };
    discover: {
      usage: (domains: string) => string;
      header: string;
      queries: (qs: string, count: number) => string;
      noneFound: string;
      kinds: Record<string, string>;
      popularityScore: (pop: string, score: number) => string;
      installCmd: (cmd: string) => string;
      installingTop: (id: string) => string;
    };
    advisories: {
      header: (count: number) => string;
      criticalTag: string;
      warnTag: string;
      meta: (pattern: string, type: string, date: string) => string;
      description: (desc: string) => string;
    };
    match: {
      usage: string;
      header: (query: string) => string;
      noneFound: string;
      scoreLabel: (score: number) => string;
      reasonLabel: (reason: string) => string;
      installLabel: (name: string) => string;
    };
    dataset: {
      header: (query: string) => string;
      noneFound: string;
      stats: (downloads: string, likes: number) => string;
      link: (url: string) => string;
    };
  };
}

const EN_MESSAGES: I18nMessages = {
  usage: `SAFE-SKILL: The Security-First Multi-Agent Skill Manager
For Claude Code, Antigravity, Cursor, Windsurf, Copilot, Codex & OpenCode

Usage:
  safe-skill                                Interactive TUI menu (or project analysis)
  safe-skill <projectDir>                   Analyze the specified project and suggest skills
  safe-skill discover "<topic>" [options]   Discover workflows from skills.sh, GitHub & HN
  safe-skill search <query>                 Search official Anthropic & community skills
  safe-skill dataset <query>                Search Hugging Face datasets (hf)
  safe-skill match <intent/prompt>          Semantic skill recommendation via natural language
  safe-skill scan [dir|skill]               S0/S1 Security & Prompt Injection scan
  safe-skill check [options]                Check installed skills for updates and integrity
  safe-skill update <name> [options]        Update a skill through the security gate
  safe-skill install <target> [options]     Install Anthropic, owner/repo@skill, GitHub/X URL
  safe-skill advisories                     List current security advisories & threats
  safe-skill mcp | --mcp                    Start STDIO Model Context Protocol server
  safe-skill doctor [skill]                 Check runtime tools and dependencies
  safe-skill passport <skill>               Verify SHA-256 integrity passport
  safe-skill menu | interactive             Open interactive terminal menu
  safe-skill --help | -h                    Show this help message

Options:
  --lang <en|tr>                            Display language (default: en, or SAFE_SKILL_LANG)
  --domain, -d <3d|pixel-vfx|audio-sfx|shader|gamedev|video>  Domain preset scan
  --target, -t <claude|antigravity|cursor|windsurf|copilot|codex|opencode>
  --global                                  Install globally to user home directory
  --workspace                               Install to current workspace directory
  --dry-run                                 Preview content and S0/S1 scan before installing
  --force, -f                               Overwrite existing installation / force warnings
  --json                                    Machine-readable JSON output
  --path <dir>                              Specify custom target directory
`,
  banner: {
    subtitle: 'S0/S1 Security Gate · SHA-256 Passport · Dependency Doctor · 7 Ecosystems'
  },
  menu: {
    header: 'Select an action from the Interactive Menu:',
    prompt: (count) => `Your choice (1-${count}) or [q] to quit: `,
    goodbye: '\n👋 Safe session ended.\n',
    starting: (label) => `\n\x1b[36m▶ Starting ${label}...\x1b[0m\n`,
    invalidChoice: (choice) =>
      `\n\x1b[31m⚠️ Invalid choice: "${choice}". Please enter one of the numbers from the menu.\x1b[0m\n`
  },
  menuItems: {
    analyze: {
      label: '🔍 Analyze Project & Suggest Skills',
      description: 'Scan the current directory tech stack and list missing skills.'
    },
    search: {
      label: '🔎 Search Skills (Official Anthropic + Community)',
      description: 'Search official Anthropic and global community skill repositories.',
      prompt: '\x1b[32mEnter search term (e.g. frontend, test, mcp): \x1b[0m'
    },
    scan: {
      label: '🛡️ Security & Prompt Injection Scan',
      description: 'Scan a skill directory with the S0/S1 security gate.',
      prompt: '\x1b[32mSkill name or directory path to scan: \x1b[0m'
    },
    check: {
      label: '🔄 Check Updates (Update Check)',
      description: 'Check upstream versions and passport integrity of installed skills.'
    },
    doctor: {
      label: '🩺 Dependency Doctor',
      description: 'Test availability of required CLI tools (git, node, python, ffmpeg, etc.).'
    },
    install: {
      label: '📦 Install Skill Safely (S0/S1 Gate)',
      description: 'Install a verified skill for Claude/Antigravity/Cursor/Windsurf/Copilot/Codex/OpenCode.',
      promptName: '\x1b[32mSkill name to install (e.g. safe-git, mcp-builder): \x1b[0m',
      promptTarget: '\x1b[32mTarget platform [claude | antigravity | cursor | windsurf | copilot | codex | opencode]: \x1b[0m'
    },
    discover: {
      label: '🧭 Discover Workflows',
      description: 'Discover new workflows across skills.sh, GitHub SKILL.md, repos, and Hacker News.',
      prompt: '\x1b[32mTopic or domain (3d, pixel-vfx, audio-sfx, shader, gamedev, video): \x1b[0m'
    },
    dataset: {
      label: '🤗 Search Hugging Face Datasets',
      description: 'Query datasets and models on Hugging Face.',
      prompt: '\x1b[32mDataset topic to search (e.g. pixel art, low poly): \x1b[0m'
    }
  },
  cli: {
    unknownCommand: (arg) => `Error: "${arg}" is not a known command or existing directory.\n`,
    scan: {
      header: '\n🛡️ SECURITY & PROMPT INJECTION SCAN (S0/S1 Gate)',
      target: (target) => `📂 Target: ${target}\n`,
      result: (verdict, count) => `Result: ${verdict} (${count} findings)`,
      matchedCode: (code) => `     └─ Matched Code: "${code}"`
    },
    doctor: {
      header: '\n🩺 RUNTIME & DEPENDENCY DOCTOR\n',
      inspected: (name) => `📦 Inspected: ${name}`,
      status: (status) => `📊 Status: ${status === 'READY' ? '🟢 READY' : '🟡 ' + status}`,
      toolChecks: '\nTool Checks:',
      required: '[Required]',
      optional: '[Optional]',
      notInstalled: 'Not Installed',
      path: (p) => `     └─ Path: ${p}`
    },
    passport: {
      missingName: 'Error: Specify the skill name or directory to inspect. E.g. safe-skill passport safe-git',
      header: '\n🛂 SKILL PASSPORT & INTEGRITY VERIFICATION',
      dir: (target) => `📂 Directory: ${target}\n`,
      notFound: '⚠️ Passport (passport.json) not found. Creating a new verified passport...',
      created: (filePath) => `✔ Passport created and sealed: ${filePath}`,
      sha256: (hash) => `  └─ SHA-256 Content Hash: ${hash}`,
      securityStatus: (verdict) => `  └─ Security Status: ${verdict}\n`,
      skill: (name, version) => `📦 Skill: ${name} (v${version})`,
      source: (src) => `🔗 Source: ${src}`,
      local: 'Local',
      commitSha: (sha) => `📌 Commit SHA: ${sha}`,
      localSnapshot: 'Local Snapshot',
      contentSha256: (hash) => `🔒 Content SHA-256: ${hash}`,
      sealedAt: (date) => `🕒 Sealed At: ${date}`,
      indexedFiles: (count) => `📁 Indexed Files: ${count}`,
      verified: '\n✔ INTEGRITY VERIFIED: Skill files match the sealed hash.\n',
      tampered: (reason) => `\n🛑 INTEGRITY VIOLATION: ${reason}\n`
    },
    search: {
      header: (query) => `\n🌐 SKILL SEARCH: "${query}"...\n`,
      anthropicHeader: (count) => `⭐ OFFICIAL ANTHROPIC SKILLS (anthropics/skills - ${count}):`,
      anthropicOfficial: 'Anthropic Official',
      source: (url) => `     Source: ${url}`,
      installCmd: (id) => `     └─ Install: safe-skill install ${id}`,
      communityHeader: (count) => `🌍 COMMUNITY SKILLS (skills.sh - ${count}):`,
      downloads: (count) => `${count} installs`,
      installLabel: (cmd) => `     └─ Install: ${cmd}`
    },
    check: {
      header: '\n🔄 UPDATE CHECK',
      scannedDir: (dir, eco) => `📂 Scanned Directory: ${dir} (Target Agent: ${eco})\n`,
      noneFound: '  No installed skills or passports found in this directory.\n',
      upToDate: '\x1b[32mUP TO DATE\x1b[0m',
      updateAvailable: '\x1b[33mUPDATE AVAILABLE\x1b[0m',
      tampered: '\x1b[31mINTEGRITY VIOLATION (TAMPERED)\x1b[0m',
      updateCmd: (name, eco) => `     └─ Update Command: safe-skill update ${name} --target ${eco}`,
      summary: (total, updates) => `\nChecked ${total} skill(s); ${updates} update(s) available.\n`
    },
    update: {
      missingName: 'Error: Specify the skill name to update or use --all.',
      header: (name) => `\n🔄 STARTING UPDATE: "${name}"`,
      location: (dir) => `📂 Location: ${dir}\n`,
      details: (reason) => `\x1b[33mDetails: ${reason}\x1b[0m\n`
    },
    install: {
      invalidName: 'Error: Invalid or missing skill name.',
      blockedTitle: (name, verdict) => `\n🛑 SECURITY GATE BLOCKED: Security risk detected in "${name}" (${verdict})!`,
      blockedFooter: '\nInstallation halted for security reasons.\n',
      dryRunTitle: (name) => `\n🧪 DRY-RUN PREVIEW: ${name}`,
      dryRunSource: (url, synthesized) =>
        `🔗 Source: ${url} (${synthesized ? 'Auto SKILL.md Synthesis' : 'Direct SKILL.md'})`,
      gateLabel: (verdict) => `🛡️ S0/S1 Security Gate: ${verdict}\n`,
      installingTitle: (name) => `\n⬇️ INSTALLING SKILL: ${name}`,
      sourceLabel: (url, synthesized) =>
        `🔗 Source: ${url} (${synthesized ? 'README/Post -> SKILL.md Synthesis' : 'Real SKILL.md'})`,
      installedLabel: (filePath) => `✔ Installed: ${filePath}`,
      passportSealed: (hashPrefix) => `🛂 SHA-256 Passport Sealed (${hashPrefix}...)\n`,
      errorPrefix: (msg) => `Error (install): ${msg}`,
      invalidNameFormat: 'Error: Invalid skill name format. Only letters, digits, _ . - are allowed.',
      targetEco: (eco) => `🎯 Target Ecosystem: ${eco}`,
      targetFile: (filePath) => `📂 Target File: ${filePath}\n`,
      alreadyExists: (filePath) => `⚠️ Target already exists, not overwritten: ${filePath}`,
      forceHint: '   └─ Add --force to overwrite.\n',
      downloadFailed: (name) => `Error: Could not fetch content for ${name}.`,
      advisoryBlocked: (name) => `\n[SECURITY] ADVISORY BLOCK: "${name}" matched a known threat pattern!`,
      advisoryCritical: '[CRITICAL]',
      advisoryStopped: 'Installation stopped by Security Gate.\n',
      scanBlocked: (name) => `\n🛑 SECURITY GATE BLOCKED: Security risk detected in "${name}"!`,
      scanMatch: (match) => `     └─ Match: "${match}"`,
      scanCancelled: '\nInstallation cancelled for security. Use --force to override.\n',
      completed: (filePath) => `✔ Installation complete: ${filePath}`,
      doctorStatus: (summary) => `🩺 Dependency Status: ${summary}\n`
    },
    analyze: {
      header: '\n🔍 PROJECT SKILL ANALYSIS REPORT (Safe-Skill)',
      dir: (targetPath) => `📂 Directory: ${targetPath}`,
      detectedEco: (eco) => `🎯 Detected Ecosystem: \x1b[1;36m${eco}\x1b[0m\n`,
      detectedTechs: (count) => `🛠️ Detected Technologies (${count}):`,
      noTechs: '  - No standard technologies detected.',
      evidence: (ev) => `Evidence: ${ev}`,
      recommendedSkills: (count) => `\n🎯 Recommended Skills for Project (${count}):`,
      recommendedTag: '⭐ [RECOMMENDED]',
      optionalTag: '  [OPTIONAL]',
      reason: (r) => `     └─ Reason: ${r}`,
      installCmd: (name, eco) => `     └─ Install: safe-skill install ${name} --target ${eco}`,
      missingWorkflowWarn: '\n⚠️ WARNING: No local project workflow (.agent/skills/<project>-workflow/SKILL.md) found.',
      missingWorkflowHint: "   └─ Install 'core-docs' to generate a project-specific workflow file.",
      activeWorkflow: '\n✔ Project-specific local workflow (.agent/skills/) is active.'
    },
    discover: {
      usage: (domains) =>
        `Usage: safe-skill discover "<topic>" | --domain <${domains}> [--limit 12] [--install-top] [--json]`,
      header: '\n🧭 AUTONOMOUS WORKFLOW RADAR (Discover Workflows)',
      queries: (qs, count) => `🔎 Queries: ${qs} (${count} results)\n`,
      noneFound: '  No matching workflows found. Try different keywords.\n',
      kinds: {
        SKILL_MD: 'READY SKILL.md',
        AGENT_TOOL: 'AGENT TOOL / MCP',
        WORKFLOW_REPO: 'OPEN SOURCE WORKFLOW',
        SHOW_HN: 'SHOW HN / ARTICLE'
      },
      popularityScore: (pop, score) => `${pop} | Score: ${score}`,
      installCmd: (cmd) => `     └─ Install: ${cmd}\n`,
      installingTop: (id) => `⬇️ Installing top-scored workflow: ${id}\n`
    },
    advisories: {
      header: (count) => `\n[SECURITY] CURRENT SECURITY ADVISORIES & THREAT INTEL (${count} Records):\n`,
      criticalTag: '[CRITICAL]',
      warnTag: '[WARNING]',
      meta: (pattern, type, date) => `     Pattern: "${pattern}" | Type: ${type} | Date: ${date}`,
      description: (desc) => `     Description: ${desc}\n`
    },
    match: {
      usage: 'Usage: safe-skill match "<describe what you want to do>"',
      header: (query) => `\n[INTENT] NATURAL LANGUAGE INTENT ANALYSIS: "${query}"\n`,
      noneFound: 'No clear matching skill found. Please try different keywords.',
      scoreLabel: (score) => `Score: ${score}`,
      reasonLabel: (reason) => `     Reason: ${reason}`,
      installLabel: (name) => `     -> Install: safe-skill install ${name}\n`
    },
    dataset: {
      header: (query) => `\n🤗 HUGGING FACE DATASET SEARCH: "${query}"...\n`,
      noneFound: '  No matching datasets found.\n',
      stats: (downloads, likes) => `${downloads} downloads, ${likes} likes`,
      link: (url) => `     └─ Link: ${url}\n`
    }
  }
};

const TR_MESSAGES: I18nMessages = {
  usage: `SAFE-SKILL: Güvenlik Öncelikli Çoklu-Ajan Beceri Yöneticisi
Claude Code, Antigravity, Cursor, Windsurf, Copilot, Codex & OpenCode için

Kullanım:
  safe-skill                                Etkileşimli TUI menüsü (veya analiz)
  safe-skill <projeDizini>                  Belirtilen projeyi analiz et ve beceri öner
  safe-skill discover "<konu>" [seçenek]    skills.sh, GitHub ve HN'den yeni iş akışları keşfet
  safe-skill search <sorgu>                 Anthropic resmi & topluluk becerilerini ara
  safe-skill dataset <sorgu>                Hugging Face veri setlerini ara (hf)
  safe-skill match <istek/prompt>           Doğal dil ile semantik beceri önerisi
  safe-skill scan [dizin|beceri]            S0/S1 Güvenlik & Prompt Injection taraması
  safe-skill check [seçenekler]             Kurulu becerilerin güncellik durumunu denetle
  safe-skill update <isim> [seçenekler]     Beceriyi güvenlik kapısıyla güncelle
  safe-skill install <hedef> [seçenekler]   Anthropic, owner/repo@skill, GitHub/X URL kur
  safe-skill advisories                     Güncel güvenlik tehdit bültenini listele
  safe-skill mcp | --mcp                    STDIO Model Context Protocol sunucusunu başlat
  safe-skill doctor [beceri]                Çalışma zamanı araç ve bağımlılıklarını denetle
  safe-skill passport <beceri>              SHA-256 bütünlük pasaportunu doğrula
  safe-skill menu | interactive             Etkileşimli terminal menüsünü aç
  safe-skill --help | -h                    Bu yardım mesajını göster

Seçenekler:
  --lang <en|tr>                            Arayüz dili (varsayılan: en, veya SAFE_SKILL_LANG)
  --domain, -d <3d|pixel-vfx|audio-sfx|shader|gamedev|video>  Hazır alan taraması
  --target, -t <claude|antigravity|cursor|windsurf|copilot|codex|opencode>
  --global                                  Kullanıcı ana dizinine global kur
  --workspace                               Mevcut çalışma alanına kur
  --dry-run                                 Kurmadan önce içeriği ve S0/S1 taramasını önizle
  --force, -f                               Mevcut kurulumun üzerine yaz / uyarıları zorla
  --json                                    Makine tarafından okunabilir JSON çıktısı
  --path <dizin>                            Özel hedef dizini belirt
`,
  banner: {
    subtitle: 'S0/S1 Güvenlik Kapısı · SHA-256 Pasaport · Bağımlılık Doktoru · 7 Ekosistem'
  },
  menu: {
    header: 'Etkileşimli Menüden Bir İşlem Seçin:',
    prompt: (count) => `Seçiminiz (1-${count}) veya çıkış için [q]: `,
    goodbye: '\n👋 Güvenli oturum sonlandırıldı.\n',
    starting: (label) => `\n\x1b[36m▶ ${label} başlatılıyor...\x1b[0m\n`,
    invalidChoice: (choice) =>
      `\n\x1b[31m⚠️ Geçersiz seçim: "${choice}". Lütfen menüdeki numaralardan birini girin.\x1b[0m\n`
  },
  menuItems: {
    analyze: {
      label: '🔍 Projeyi Analiz Et ve Becerileri Öner',
      description: 'Mevcut dizinin teknoloji yığınını tara ve eksik becerileri listele.'
    },
    search: {
      label: '🔎 Beceri Ara (Anthropic Resmi + Topluluk)',
      description: 'Resmi Anthropic ve küresel topluluk deposunda beceri arayın.',
      prompt: '\x1b[32mAramak istediğiniz terimi girin (örn: frontend, test, mcp): \x1b[0m'
    },
    scan: {
      label: '🛡️ Güvenlik ve Prompt Injection Taraması',
      description: 'Bir becerinin dosyalarını S0/S1 güvenlik kapısıyla tarayın.',
      prompt: '\x1b[32mTaranacak beceri adı veya dizin yolu: \x1b[0m'
    },
    check: {
      label: '🔄 Güncellemeleri Denetle (Update Check)',
      description: 'Kurulu becerilerin upstream sürümlerini ve pasaport bütünlüğünü kontrol et.'
    },
    doctor: {
      label: '🩺 Sistem Bağımlılık Doktoru (Dependency Doctor)',
      description: 'Gerekli CLI araçlarının (git, node, python, ffmpeg vb.) varlığını test edin.'
    },
    install: {
      label: '📦 Güvenli Beceri Kur (Install with S0/S1 Gate)',
      description: 'Hedef platformu seçerek (Claude/Antigravity/Cursor/Windsurf/Copilot/Codex/OpenCode) doğrulanmış beceri yükleyin.',
      promptName: '\x1b[32mKurulacak beceri adı (örn: safe-git, mcp-builder): \x1b[0m',
      promptTarget: '\x1b[32mHedef platform [claude | antigravity | cursor | windsurf | copilot | codex | opencode]: \x1b[0m'
    },
    discover: {
      label: '🧭 Otonom İş Akışı Radarı (Discover Workflows)',
      description: 'skills.sh, GitHub SKILL.md, GitHub repoları ve Hacker News üzerinden yeni iş akışları keşfedin.',
      prompt: '\x1b[32mKonu veya alan (3d, pixel-vfx, audio-sfx, shader, gamedev, video): \x1b[0m'
    },
    dataset: {
      label: '🤗 Hugging Face Veri Seti Ara (Datasets Search)',
      description: 'Hugging Face üzerindeki veri setlerini ve modelleri sorgulayın.',
      prompt: '\x1b[32mAranacak veri seti konusu (örn: pixel art, low poly): \x1b[0m'
    }
  },
  cli: {
    unknownCommand: (arg) => `Hata: "${arg}" bilinen bir komut veya var olan bir dizin değil.\n`,
    scan: {
      header: '\n🛡️ GÜVENLİK VE PROMPT INJECTION TARAMASI (S0/S1 Gate)',
      target: (target) => `📂 Hedef: ${target}\n`,
      result: (verdict, count) => `Sonuç: ${verdict} (${count} bulgu)`,
      matchedCode: (code) => `     └─ Eşleşen Kod: "${code}"`
    },
    doctor: {
      header: '\n🩺 ÇALIŞMA ZAMANI VE BAĞIMLILIK DOKTORU (Dependency Doctor)\n',
      inspected: (name) => `📦 İncelenen: ${name}`,
      status: (status) => `📊 Durum: ${status === 'READY' ? '🟢 READY' : '🟡 ' + status}`,
      toolChecks: '\nAraç Denetimleri:',
      required: '[Zorunlu]',
      optional: '[İsteğe Bağlı]',
      notInstalled: 'Kurulu Değil',
      path: (p) => `     └─ Yol: ${p}`
    },
    passport: {
      missingName: 'Hata: İncelenecek beceri adını veya dizinini belirtin. Örn: safe-skill passport safe-git',
      header: '\n🛂 BECERİ PASAPORTU VE BÜTÜNLÜK DOĞRULAMASI',
      dir: (target) => `📂 Dizin: ${target}\n`,
      notFound: '⚠️ Pasaport (passport.json) bulunamadı. Yeni bir doğrulanmış pasaport oluşturuluyor...',
      created: (filePath) => `✔ Pasaport başarıyla oluşturuldu ve mühürlendi: ${filePath}`,
      sha256: (hash) => `  └─ SHA-256 İçerik Hash: ${hash}`,
      securityStatus: (verdict) => `  └─ Güvenlik Durumu: ${verdict}\n`,
      skill: (name, version) => `📦 Beceri: ${name} (v${version})`,
      source: (src) => `🔗 Kaynak: ${src}`,
      local: 'Yerel',
      commitSha: (sha) => `📌 Commit SHA: ${sha}`,
      localSnapshot: 'Yerel Snapshot',
      contentSha256: (hash) => `🔒 İçerik SHA-256: ${hash}`,
      sealedAt: (date) => `🕒 Mühürlenme Tarihi: ${date}`,
      indexedFiles: (count) => `📁 İndekslenen Dosya: ${count} adet`,
      verified: '\n✔ BÜTÜNLÜK DOĞRULANDI: Beceri dosyaları mühürlenen hash ile birebir eşleşiyor.\n',
      tampered: (reason) => `\n🛑 BÜTÜNLÜK İHLALİ: ${reason}\n`
    },
    search: {
      header: (query) => `\n🌐 BECERİ ARAMASI: "${query}"...\n`,
      anthropicHeader: (count) => `⭐ ANTHROPIC RESMİ BECERİLERİ (anthropics/skills - ${count} adet):`,
      anthropicOfficial: 'Anthropic Resmi',
      source: (url) => `     Kaynak: ${url}`,
      installCmd: (id) => `     └─ Yükle: safe-skill install ${id}`,
      communityHeader: (count) => `🌍 TOPLULUK BECERİLERİ (skills.sh - ${count} adet):`,
      downloads: (count) => `${count} indirme`,
      installLabel: (cmd) => `     └─ Yükle: ${cmd}`
    },
    check: {
      header: '\n🔄 GÜNCELLEME DENETİMİ (Update Check)',
      scannedDir: (dir, eco) => `📂 Taranan Dizin: ${dir} (Hedef Ajan: ${eco})\n`,
      noneFound: '  Bu dizinde kurulu beceri veya pasaport bulunamadı.\n',
      upToDate: '\x1b[32mGÜNCEL\x1b[0m',
      updateAvailable: '\x1b[33mGÜNCELLEME MEVCUT\x1b[0m',
      tampered: '\x1b[31mBÜTÜNLÜK İHLALİ (TAMPERED)\x1b[0m',
      updateCmd: (name, eco) => `     └─ Güncelleme Komutu: safe-skill update ${name} --target ${eco}`,
      summary: (total, updates) => `\nToplam ${total} beceri denetlendi; ${updates} güncelleme mevcut.\n`
    },
    update: {
      missingName: 'Hata: Güncellenecek beceri adını belirtin veya --all kullanın.',
      header: (name) => `\n🔄 GÜNCELLEME BAŞLATILIYOR: "${name}"`,
      location: (dir) => `📂 Konum: ${dir}\n`,
      details: (reason) => `\x1b[33mDetaylar: ${reason}\x1b[0m\n`
    },
    install: {
      invalidName: 'Hata: Geçersiz veya eksik beceri adı.',
      blockedTitle: (name, verdict) =>
        `\n🛑 GÜVENLİK KAPISI ENGELİ: "${name}" içeriğinde güvenlik riski tespit edildi (${verdict})!`,
      blockedFooter: '\nKurulum güvenlik nedeniyle durduruldu.\n',
      dryRunTitle: (name) => `\n🧪 DRY-RUN ÖNİZLEME: ${name}`,
      dryRunSource: (url, synthesized) =>
        `🔗 Kaynak: ${url} (${synthesized ? 'Otomatik SKILL.md Sentezi' : 'Doğrudan SKILL.md'})`,
      gateLabel: (verdict) => `🛡️ S0/S1 Güvenlik Kapısı: ${verdict}\n`,
      installingTitle: (name) => `\n⬇️ BECERİ KURULUMU: ${name}`,
      sourceLabel: (url, synthesized) =>
        `🔗 Kaynak: ${url} (${synthesized ? 'README/Post -> SKILL.md Sentezi' : 'Gerçek SKILL.md'})`,
      installedLabel: (filePath) => `✔ Kuruldu: ${filePath}`,
      passportSealed: (hashPrefix) => `🛂 SHA-256 Pasaport Mühürlendi (${hashPrefix}...)\n`,
      errorPrefix: (msg) => `Hata (install): ${msg}`,
      invalidNameFormat: 'Hata: Geçersiz beceri adı formatı. Yalnızca harf, rakam, _ . - kullanılabilir.',
      targetEco: (eco) => `🎯 Hedef Ekosistem: ${eco}`,
      targetFile: (filePath) => `📂 Hedef Dosya: ${filePath}\n`,
      alreadyExists: (filePath) => `⚠️ Hedef zaten mevcut, üzerine yazılmadı: ${filePath}`,
      forceHint: '   └─ Üzerine yazmak için --force ekleyin.\n',
      downloadFailed: (name) => `Hata: ${name} içeriği alınamadı.`,
      advisoryBlocked: (name) => `\n[SECURITY] GÜVENLİK BÜLTENİ ENGELİ: "${name}" bilinen bir tehdit deseniyle eşleşti!`,
      advisoryCritical: '[KRİTİK]',
      advisoryStopped: 'Kurulum Güvenlik Kapısı tarafından durduruldu.\n',
      scanBlocked: (name) => `\n🛑 GÜVENLİK KAPISI ENGELİ: "${name}" içeriğinde güvenlik riski tespit edildi!`,
      scanMatch: (match) => `     └─ Eşleşme: "${match}"`,
      scanCancelled: '\nİşlem güvenliği için kurulum iptal edildi. Zorlamak için --force kullanın.\n',
      completed: (filePath) => `✔ Kurulum tamamlandı: ${filePath}`,
      doctorStatus: (summary) => `🩺 Bağımlılık Durumu: ${summary}\n`
    },
    analyze: {
      header: '\n🔍 PROJE BECERİ ANALİZ RAPORU (Safe-Skill)',
      dir: (targetPath) => `📂 Dizin: ${targetPath}`,
      detectedEco: (eco) => `🎯 Tespit Edilen Ekosistem: \x1b[1;36m${eco}\x1b[0m\n`,
      detectedTechs: (count) => `🛠️ Tespit Edilen Teknolojiler (${count}):`,
      noTechs: '  - Herhangi bir standart teknoloji tespit edilemedi.',
      evidence: (ev) => `Kanıt: ${ev}`,
      recommendedSkills: (count) => `\n🎯 Projeye Önerilen Beceriler (${count}):`,
      recommendedTag: '⭐ [ÖNERİLEN]',
      optionalTag: '  [İSTEĞE BAĞLI]',
      reason: (r) => `     └─ Neden: ${r}`,
      installCmd: (name, eco) => `     └─ Kur: safe-skill install ${name} --target ${eco}`,
      missingWorkflowWarn: '\n⚠️ UYARI: Bu projede yerel bir iş akışı (.agent/skills/<proje>-workflow/SKILL.md) bulunamadı.',
      missingWorkflowHint: "   └─ 'core-docs' kurarak projenin özel iş akışı dosyasını üretebilirsiniz.",
      activeWorkflow: '\n✔ Proje-özel yerel iş akışı (.agent/skills/) aktif.'
    },
    discover: {
      usage: (domains) =>
        `Kullanım: safe-skill discover "<konu>" | --domain <${domains}> [--limit 12] [--install-top] [--json]`,
      header: '\n🧭 OTONOM İŞ AKIŞI RADARI (Discover Workflows)',
      queries: (qs, count) => `🔎 Sorgular: ${qs} (${count} sonuç)\n`,
      noneFound: '  Eşleşen iş akışı bulunamadı. Farklı anahtar kelimeler deneyin.\n',
      kinds: {
        SKILL_MD: 'HAZIR SKILL.md',
        AGENT_TOOL: 'AJAN ARACI / MCP',
        WORKFLOW_REPO: 'AÇIK KAYNAK İŞ AKIŞI',
        SHOW_HN: 'SHOW HN / MAKALE'
      },
      popularityScore: (pop, score) => `${pop} | Skor: ${score}`,
      installCmd: (cmd) => `     └─ Kur: ${cmd}\n`,
      installingTop: (id) => `⬇️ En yüksek skorlu iş akışı kuruluyor: ${id}\n`
    },
    advisories: {
      header: (count) => `\n[SECURITY] GÜNCEL GÜVENLİK BÜLTENİ VE TEHDİT İSTİHBARATI (${count} Kayıt):\n`,
      criticalTag: '[KRİTİK]',
      warnTag: '[UYARI]',
      meta: (pattern, type, date) => `     Desen: "${pattern}" | Tür: ${type} | Tarih: ${date}`,
      description: (desc) => `     Açıklama: ${desc}\n`
    },
    match: {
      usage: 'Kullanım: safe-skill match "<ne yapmak istediğinizi anlatın>"',
      header: (query) => `\n[INTENT] DOĞAL DİL NİYET ANALİZİ: "${query}"\n`,
      noneFound: 'Eşleşen belirgin bir beceri bulunamadı. Lütfen farklı anahtar kelimelerle deneyin.',
      scoreLabel: (score) => `Skor: ${score}`,
      reasonLabel: (reason) => `     Gerekçe: ${reason}`,
      installLabel: (name) => `     -> Kur: safe-skill install ${name}\n`
    },
    dataset: {
      header: (query) => `\n🤗 HUGGING FACE VERİ SETİ ARAMASI: "${query}"...\n`,
      noneFound: '  Eşleşen veri seti bulunamadı.\n',
      stats: (downloads, likes) => `${downloads} indirme, ${likes} beğeni`,
      link: (url) => `     └─ Link: ${url}\n`
    }
  }
};

export const MESSAGES: Record<SupportedLang, I18nMessages> = {
  en: EN_MESSAGES,
  tr: TR_MESSAGES
};

export function getMessages(lang: SupportedLang = 'en'): I18nMessages {
  return MESSAGES[lang] ?? EN_MESSAGES;
}
