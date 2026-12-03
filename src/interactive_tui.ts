import readline from 'node:readline';
import { getMessages, type SupportedLang } from './i18n.ts';

export interface MenuItem {
  key: string;
  label: string;
  description: string;
  action: () => Promise<void> | void;
}

const BANNER_INNER_WIDTH = 76;

function formatBoxRow(plainText: string, styledText: string): string {
  const pad = Math.max(0, BANNER_INNER_WIDTH - plainText.length);
  return `\x1b[36m║\x1b[0m${styledText}${' '.repeat(pad)}\x1b[36m║\x1b[0m`;
}

export function printBanner(lang: SupportedLang = 'en'): void {
  const { banner } = getMessages(lang);
  const border = '═'.repeat(BANNER_INNER_WIDTH);
  const line1Plain = '   SAFE-SKILL · The Security-First Agent Skill Manager';
  const line1Styled = '   \x1b[1;32mSAFE-SKILL\x1b[0m \x1b[90m·\x1b[0m The Security-First Agent Skill Manager';
  const line2Plain = '   Claude Code, Antigravity, Cursor, Windsurf, Copilot, Codex & OpenCode';
  const line2Styled = `   \x1b[90mClaude Code, Antigravity, Cursor, Windsurf, Copilot, Codex & OpenCode\x1b[0m`;

  console.clear();
  console.log(`\x1b[36m╔${border}╗\x1b[0m`);
  console.log(formatBoxRow(line1Plain, line1Styled));
  console.log(formatBoxRow(line2Plain, line2Styled));
  console.log(`\x1b[36m╚${border}╝\x1b[0m`);
  console.log(`\x1b[90m${banner.subtitle}\x1b[0m\n`);
}

export async function askQuestion(promptText: string): Promise<string> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  return new Promise((resolve) => {
    rl.question(promptText, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

export async function runInteractiveMenu(
  menuItems: MenuItem[],
  lang: SupportedLang = 'en'
): Promise<void> {
  const { menu } = getMessages(lang);
  printBanner(lang);
  console.log(`\x1b[1m${menu.header}\x1b[0m\n`);

  for (let i = 0; i < menuItems.length; i++) {
    const item = menuItems[i];
    console.log(`  \x1b[1;33m[${item.key}]\x1b[0m \x1b[1m${item.label}\x1b[0m`);
    console.log(`      \x1b[90m└─ ${item.description}\x1b[0m`);
  }
  console.log('');

  const choice = await askQuestion(`\x1b[32m${menu.prompt(menuItems.length)}\x1b[0m`);

  if (choice.toLowerCase() === 'q' || choice === '0') {
    console.log(menu.goodbye);
    return;
  }

  const selected = menuItems.find((m) => m.key.toLowerCase() === choice.toLowerCase());
  if (selected) {
    console.log(menu.starting(selected.label));
    await selected.action();
  } else {
    console.log(menu.invalidChoice(choice));
  }
}
