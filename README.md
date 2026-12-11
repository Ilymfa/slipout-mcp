# Slipout MCP — Live AI Coding Status on Your macOS Lock Screen

[![macOS 12+](https://img.shields.io/badge/macOS-12%2B%20Universal-111827?style=flat-square&logo=apple)](https://slipout.app/?ref=github-mcp)
[![Transport: stdio](https://img.shields.io/badge/MCP%20Transport-local%20stdio-2563EB?style=flat-square)](https://slipout.app/ai-coding-tools-setup/)
[![Offline](https://img.shields.io/badge/100%25%20Offline-Zero%20Telemetry-059669?style=flat-square)](https://slipout.app/privacy/)
[![Glama MCP Server](https://glama.ai/mcp/servers/Ilymfa/slipout-mcp/badges/score.svg)](https://glama.ai/mcp/servers/Ilymfa/slipout-mcp)
[![Slipout Mcp on AI Agents Listing](https://aiagentslisting.com/slipout-mcp/badge.svg?claim=1b7a1d25d4d3a077874e3e7107ce9800)](https://aiagentslisting.com/mcp/slipout-mcp)

Official open-source **Model Context Protocol (MCP)** `stdio` server (`src/index.mjs`), configuration templates, and tool schema for **[Slipout](https://slipout.app/?ref=github-mcp)** — a native SwiftUI away-screen for macOS.

Press **`⇧⌘L`** when stepping away for a quick break or resting your eyes: Slipout locks keyboard & mouse across all displays, keeps your Mac awake and your desk visibly active without root privileges (`IOPMAssertion`), blurs your code behind live Frosted Glass, and floats a status card that glows amber the second **Claude Code, Codex, Cursor, Qoder, WorkBuddy, Windsurf, Trae, Cline, or Zed** stops waiting for approval—so you spot it immediately when glancing back from across the room or returning to your desk.

![Slipout Frosted Lock Screen Live AI Coding Status](assets/demo-ai-lock-screen.gif)

---

## Why Local `stdio` MCP + Native Hooks?

- **Zero open ports, zero daemon**: Runs locally via `/Applications/Slipout.app/Contents/MacOS/slipout-status mcp` over `stdio`.
- **100% offline & privacy-first**: Never reads your source code, never transmits prompts, zero telemetry.
- **Café Privacy Mode**: One toggle hides all task titles so only neutral status pills (`Running`, `Needs approval · Bash`, `Done`) appear over Frosted Glass or a 0% wallpaper.
- **Read-only Transparent Mode**: Need a coworker to read a page on your screen without touching your keyboard or switching into Slack? Switch to 100% Transparent lock and unlock back in with Touch ID.

| Frosted Glass + Amber Approval Alert | Café Privacy Mode (`Hide task titles`) |
| :---: | :---: |
| ![Frosted Glass Live AI Card](assets/frosted-ai-card.png) | ![Café Privacy Mode](assets/cafe-privacy-mode.png) |

---

## Quick Start (30 Seconds)

### 1. Install Slipout for macOS
Download the signed & notarized Universal Binary (Apple Silicon & Intel, macOS 12+):
- **Website & 7-day no-card free trial**: [https://slipout.app](https://slipout.app/?ref=github-mcp) ($9.99 one-time early-bird license after trial)
- **Direct DMG**: [Slipout-latest.dmg](https://downloads.slipout.app/Slipout-latest.dmg)

> **Using Claude Code, Codex (including ChatGPT Work), Antigravity, Cursor, Gemini CLI, OpenCode, Kimi Code, WorkBuddy, or Qoder?**
> You don't even need to edit MCP JSON manually — open **Slipout → AI Coding Tools** and flip one switch. Slipout auto-manages zero-token native hooks (automatically backing up existing configs to `.slipout.bak`, guarding commands with binary existence checks, and restoring cleanly on toggle-off).

---

### 2. Connect via Local `stdio` MCP (Windsurf, Trae, Cline, Roo Code, Zed, Claude Desktop)

Add this entry to your editor or agent's MCP configuration file:

```json
{
  "mcpServers": {
    "slipout": {
      "command": "/Applications/Slipout.app/Contents/MacOS/slipout-status",
      "args": ["mcp"]
    }
  }
}
```

### 3. Or Paste This 1-Line Prompt to Any AI Agent

```text
Read https://slipout.app/integrate.md and configure this AI tool to report live status to Slipout on my Mac lock screen.
```

---

## Exposed MCP Tools

The local `stdio` MCP server (`slipout-status mcp`) exposes two lightweight tools:

### `update_lock_status`
Updates or creates a live status item on the Slipout lock screen card.

| Parameter | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `state` | `string` | Yes | One of `"running"`, `"waiting"`, `"done"`, or `"failed"` |
| `summary` | `string` | No | Concise, privacy-safe task title (max 44 chars; avoid secrets or raw paths) |
| `task_id` | `string` | No | Stable task or session identifier so subsequent updates overwrite the same card row |

### `clear_lock_status`
Removes a completed or dismissed task from the lock screen card.

| Parameter | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `task_id` | `string` | No | Task/session identifier to clear (omitting clears the default task entry) |

---

## Bonus: Shell / Build Script CLI

You can also push Xcode builds, test suites, or long shell pipelines straight to the lock screen:

```bash
HELPER="/Applications/Slipout.app/Contents/MacOS/slipout-status"

"$HELPER" running "Building release" --id "build" \
  && swift build -c release \
  && "$HELPER" done "Building release" --id "build" \
  || "$HELPER" fail "Building release" --id "build"
```

---

## Supported Tools Overview

| Tool | Recommended Setup | Approval Alert |
| :--- | :--- | :---: |
| **Claude Code** | 1-switch native hook in Slipout (`~/.claude/settings.json`) | Yes |
| **Codex / ChatGPT Work** | 1-switch native hook in Slipout (`~/.codex/hooks.json` & `config.toml`) | Yes |
| **Antigravity** | 1-switch native hook in Slipout (`~/.gemini/config/hooks.json`) | Yes |
| **Cursor** | 1-switch native hook in Slipout (`~/.cursor/hooks.json`) | Yes |
| **Gemini CLI** | 1-switch native hook in Slipout (`~/.gemini/settings.json`) | Status & Done |
| **OpenCode** | 1-switch native plugin in Slipout | Status & Done |
| **Kimi Code** | 1-switch native hook in Slipout (`~/.kimi-code/config.toml`) | Status & Done |
| **WorkBuddy** | 1-switch native hook in Slipout (`~/.workbuddy/settings.json`) | Yes |
| **Qoder** | 1-switch native hook in Slipout (`~/.qoder/settings.json`) | Yes |
| **Windsurf / Trae / Cline / Roo Code / Zed** | Local `stdio` MCP (`slipout-status mcp`, auto-detects client tool name) | Yes |

---

## Links & Support

- **Homepage**: [https://slipout.app](https://slipout.app/?ref=github-mcp)
- **30-Second Setup Guide**: [https://slipout.app/ai-coding-tools-setup/](https://slipout.app/ai-coding-tools-setup/)
- **CLI, URL Scheme & Shortcuts Automation Guide**: [https://slipout.app/macos-automation-cli-shortcuts/](https://slipout.app/macos-automation-cli-shortcuts/)
- **Glama MCP Listing & Inspector**: [Slipout MCP on Glama](https://glama.ai/mcp/servers/Ilymfa/slipout-mcp) — browse exposed tools, quality score, and test online with [MCP Inspector](https://glama.ai/mcp/inspector)
- **Agent Integration Spec (`integrate.md`)**: [integrate.md](integrate.md) · [https://slipout.app/integrate.md](https://slipout.app/integrate.md)
- **60-Second Video Walkthrough**: [YouTube Demo](https://youtu.be/6JrJbl1pSeQ)
- **Support**: `support@slipout.app`

## License

The documentation, schemas, and MCP configuration templates in this repository are released under the [MIT License](LICENSE). The companion macOS application **Slipout** is commercial software with a 7-day no-card free trial.
