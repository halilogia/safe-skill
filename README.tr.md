<div align="center">

# 🛡️ Safe-Skill (Türkçe Kılavuz)

**Güvenlik Öncelikli Çoklu Ajan Beceri Yöneticisi & Otonom İş Akışı Radarı**<br>
Açık web'deki bilinmeyen yapay zeka iş akışlarını keşfedin, her baytı S0/S1 güvenlik kapısından geçirin, SHA-256 pasaportuyla mühürleyin ve 7 kodlama ajanı ekosistemine **sıfır çalışma zamanı bağımlılığıyla** yönlendirin.

[![Tests](https://github.com/halilogia/safe-skill/actions/workflows/test.yml/badge.svg)](https://github.com/halilogia/safe-skill/actions/workflows/test.yml)
[![Node](https://img.shields.io/badge/Node-%3E%3D22.6.0-339933?logo=node.js&logoColor=white)](https://nodejs.org)
[![Zero Dependencies](https://img.shields.io/badge/Dependencies-0-0ea5e9)](package.json)
[![MCP Server](https://img.shields.io/badge/MCP-9%20Tools%20(STDIO)-8b5cf6)](src/mcp_server.ts)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

[**Genel Bakış**](#-neden-safe-skill) · [**İş Akışı Radarı**](#-otonom-i%C5%9F-ak%C4%B1%C5%9F%C4%B1-radar%C4%B1-discover) · [**Mimari**](#%EF%B8%8F-mimari--g%C3%BCvenlik-kap%C4%B1s%C4%B1) · [**Hızlı Başlangıç**](#-h%C4%B1zl%C4%B1-ba%C5%9Flang%C4%B1%C3%A7) · [**Ekosistemler**](#-7-ajan-ekosistemi-y%C3%B6nlendirmesi) · [**MCP Sunucusu**](#-mcp-sunucusu-entegrasyonu) · [**English**](README.md)

<br>

<img src="screenshots/preview.png" alt="Safe-Skill Etkileşimli Terminal" width="820" />

</div>

---

## ⚡ Neden Safe-Skill?

Modern yapay zeka kodlama ajanları (`Claude Code`, `Cursor`, `Windsurf`, `Copilot`, `Codex`, `Antigravity`, `OpenCode`) harici `SKILL.md` yönergelerine ve MCP iş akışlarına güvenir. Bugün iki kritik boşluk vardır:

| 1. Keşif Körlüğü | 2. Tedarik Zinciri Riski |
| :--- | :--- |
| Çığır açan iş akışları (prosedürel 3D, piksel VFX, oyun sesi, shader'lar) X gönderilerine, indekslenmemiş GitHub `SKILL.md` commit'lerine ve `Show HN` paylaşımlarına dağılmıştır. | Standart yöneticiler uzak markdown ve betikleri **sıfır denetimle** doğrudan diske kopyalar — makineleri prompt enjeksiyonlarına, `curl \| sh` arka kapılarına ve sessiz TOCTOU kurcalamalarına açık bırakır. |

**Safe-Skill her ikisini de tek bir deterministik, sıfır bağımlılıklı CLI & MCP sunucusunda çözer.**

---

## 🧭 Otonom İş Akışı Radarı (`discover`)

X'te manuel gezinmek veya binlerce GitHub reposunu taramak yerine, `discover` paralel olarak **4 canlı yüksek sinyalli kaynağa** yayılır, spam fork'ları eler ve sonuçları ajan hazır olma durumuna göre sıralar:

- **`skills.sh` Kayıt Defteri** — paketlenmiş ajan becerileri (`owner/repo@skill`)
- **GitHub `SKILL.md` Kod İndeksi** — henüz kayıt defterlerine girmemiş yeni yayınlanan beceriler
- **GitHub Yüksek Sinyalli Repolar** — prosedürel hatlar, CLI araçları ve MCP sunucuları
- **Hacker News `Show HN`** — geliştiricilerin paylaştığı yapay zeka ve yaratıcı iş akışları

| Alan Ön Ayarı | Komut | Keşfettikleri |
| :--- | :--- | :--- |
| **`3d`** | `npx safe-skill discover --domain 3d --lang tr` | Prosedürel 3D, Blender MCP, bitki örtüsü, glTF/GLB üreticileri |
| **`pixel-vfx`** | `npx safe-skill discover --domain pixel-vfx --lang tr` | `pixelfx`, sprite sheet üreticileri, prosedürel piksel sanatı |
| **`audio-sfx`** | `npx safe-skill discover --domain audio-sfx --lang tr` | `sfxr`, prosedürel oyun sesi, ElevenLabs SFX becerileri |
| **`shader`** | `npx safe-skill discover --domain shader --lang tr` | Godot shader'ları, GLSL VFX, SDF ve prosedürel shader'lar |
| **`gamedev`** | `npx safe-skill discover --domain gamedev --lang tr` | Godot MCP, oyun varlığı hatları, motor araçları |
| **`video`** | `npx safe-skill discover --domain video --lang tr` | FFmpeg hatları, Remotion, yapay zeka video iş akışları |

---

## 🛡️ Mimari & Güvenlik Kapısı

```mermaid
flowchart LR
    Src["4 Canlı Kaynak<br/>(skills.sh · GitHub · HN · X)"] --> Discover["discover / search"]
    Discover --> Stage["Geçici Hazırlık Dizini<br/>(Önce hedefe asla yazmaz)"]
    Stage --> Gate{"S0/S1 Güvenlik Kapısı"}
    Gate -->|"Enjeksiyon / Sızıntı / Base64 / Yıkıcı"| Block["🛑 ENGELLE & GERİ AL"]
    Gate -->|"TEMİZ"| Seal["🛂 SHA-256 passport.json Mühürle"]
    Seal --> Route["🎯 7 Ajan Ekosistemi Adaptörü"]
```

- **S0 İçerik Savunması:** Prompt enjeksiyonlarını, jailbreak'leri, gizli HTML yorumlarını, sıfır genişlikli/çift yönlü Unicode'u (`Trojan Source`) ve Latin/Kiril homoglyph'lerini tespit eder.
- **S1 Eylem Savunması:** `curl | sh`, PowerShell `IEX`, reverse shell, kimlik bilgisi sızdırma (`~/.ssh`, `~/.aws`), Base64 ile gizlenmiş yükleri ve MCP yapılandırma zehirlenmesini (`mcp_config.json`) engeller.
- **Gerçek Topluluk Kurulumu:** `install owner/repo@skill` veya `install <github-veya-x-url>` gerçek `SKILL.md` dosyasını indirir (veya `README.md` / X gönderisinden sentezler) ve çalışma alanınıza dokunmadan önce güvenlik kapısından geçirir.

---

## 🚀 Hızlı Başlangıç

**Node.js `>= 22.6.0`** gerektirir (yerleşik `--experimental-strip-types` kullanır — derleme adımı yok, `node_modules` yok).

Türkçe CLI çıktısı için `--lang tr` bayrağını kullanın (varsayılan: `en`) veya `SAFE_SKILL_LANG=tr` ortam değişkenini ayarlayın:

```bash
# Konu veya alan ön ayarına göre bilinmeyen iş akışlarını keşfet
npx safe-skill discover "pixel vfx" --lang tr
npx safe-skill discover --domain 3d --lang tr

# Kurmadan önce uzak bir beceriyi veya GitHub reposunu önizle ve güvenlik taramasından geçir
npx safe-skill install bgrenat/godot-game-dev-studio --dry-run --lang tr

# Resmi Anthropic, topluluk (owner/repo@skill) veya X/GitHub iş akışlarını kur
npx safe-skill install frontend-design --target claude --lang tr
npx safe-skill install vladmdgolam/agent-skills@blender-mcp --target antigravity --lang tr

# Yerel bir beceri dizinini tara ve SHA-256 bütünlüğünü doğrula
npx safe-skill scan ./path/to/skill --lang tr
npx safe-skill check --lang tr
npx safe-skill doctor --lang tr
```

---

## 🎯 7 Ajan Ekosistemi Yönlendirmesi

| Ekosistem | Bayrak | Çalışma Alanı Hedefi | Biçim |
| :--- | :--- | :--- | :--- |
| **Google Antigravity** | `--target antigravity` | `.gemini/skills/<name>/SKILL.md` | `SKILL.md` |
| **Claude Code** | `--target claude` | `.claude/skills/<name>/SKILL.md` | `SKILL.md` |
| **Cursor** | `--target cursor` | `.cursor/rules/<name>.mdc` | `.mdc` frontmatter |
| **Windsurf** | `--target windsurf` | `.windsurf/rules/<name>.md` | Markdown kuralı |
| **GitHub Copilot** | `--target copilot` | `.github/instructions/<name>.instructions.md` | `applyTo: "**"` |
| **OpenAI Codex** | `--target codex` | `.codex/skills/<name>/SKILL.md` | `SKILL.md` |
| **OpenCode** | `--target opencode` | `.opencode/skills/<name>/SKILL.md` | `SKILL.md` |

---

## 🔌 MCP Sunucusu Entegrasyonu

Safe-Skill'in **9 yerel aracını** (`discover_workflows`, `scan_skill`, `install_safe_skill`, `search_skills`, `match_intent`, `verify_passport`, `diagnose_dependencies`, `check_updates`, `check_advisories`) STDIO JSON-RPC 2.0 üzerinden sunun:

```json
{
  "mcpServers": {
    "safe-skill": {
      "command": "npx",
      "args": ["-y", "safe-skill", "mcp"]
    }
  }
}
```

---

## 🛠️ Geliştirme & Dokümanlar

```bash
git clone https://github.com/halilogia/safe-skill.git
cd safe-skill
npm test
```

[Mimari](ARCHITECTURE.md) · [Yol Haritası](ROADMAP.md) · [Değişiklik Günlüğü](CHANGELOG.md) · [Bilgi Tabanı](KNOWLEDGE.md) · [Görevler](TASKS.md) · [Ajanlar](AGENTS.md) · [Tasarım](DESIGN.md) · [MIT Lisansı](LICENSE)
