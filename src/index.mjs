#!/usr/bin/env node
/**
 * Slipout MCP Server (local stdio transport, zero dependencies).
 *
 * Bridges standard Model Context Protocol (MCP) JSON-RPC 2.0 tool calls to the
 * bundled macOS Slipout helper binary (`/Applications/Slipout.app/Contents/MacOS/slipout-status`)
 * so AI coding agents (Windsurf, Trae, Cline, Roo Code, Zed, Claude Desktop, etc.)
 * can display live progress and amber "Needs approval" alerts on your frosted Mac lock screen.
 */

import { execFileSync } from "node:child_process";
import { accessSync, constants, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";

const SERVER_INFO = {
  name: "slipout-mcp",
  version: "1.0.0",
};

const HELPER_PATH =
  process.env.SLIPOUT_STATUS_BIN ||
  "/Applications/Slipout.app/Contents/MacOS/slipout-status";

const FALLBACK_DIR =
  process.env.SLIPOUT_STATUS_DIR || join(tmpdir(), "slipout-mcp-status");

const DEFAULT_TASK_ID = `mcp-${process.pid}`;

const VALID_STATES = new Set(["running", "waiting", "done", "failed"]);

const TOOLS = [
  {
    name: "update_lock_status",
    description:
      "Update sanitized AI coding task progress displayed on Slipout's macOS frosted lock screen. Use 'waiting' to trigger an amber approval alert.",
    inputSchema: {
      type: "object",
      properties: {
        state: {
          type: "string",
          enum: ["running", "waiting", "done", "failed"],
          description:
            "Current task state: 'running' (active), 'waiting' (amber approval alert), 'done' (completed), or 'failed'.",
        },
        summary: {
          type: "string",
          description:
            "Short, privacy-safe task title without secrets, prompts, or raw file paths (max 44 chars).",
        },
        task_id: {
          type: "string",
          description:
            "Stable session or task identifier so subsequent updates overwrite the same lock screen row.",
        },
      },
      required: ["state"],
      additionalProperties: false,
    },
  },
  {
    name: "clear_lock_status",
    description: "Remove a completed or dismissed task item from Slipout's macOS lock screen.",
    inputSchema: {
      type: "object",
      properties: {
        task_id: {
          type: "string",
          description: "Task or session identifier to clear from the lock screen.",
        },
      },
      additionalProperties: false,
    },
  },
];

function sanitizeSummary(raw) {
  if (typeof raw !== "string") return "";
  return raw.replace(/[\r\n\t]+/g, " ").trim().slice(0, 44);
}

function sanitizeTaskId(raw) {
  if (typeof raw !== "string" || !raw.trim()) return DEFAULT_TASK_ID;
  return raw.replace(/[^a-zA-Z0-9._-]/g, "-").slice(0, 64) || DEFAULT_TASK_ID;
}

function isHelperExecutable() {
  try {
    accessSync(HELPER_PATH, constants.X_OK);
    return true;
  } catch {
    return false;
  }
}

function mapStateToCliSubcommand(state) {
  return state === "failed" ? "fail" : state;
}

function handleUpdateLockStatus(args) {
  const rawState = typeof args?.state === "string" ? args.state.toLowerCase() : "running";
  const state = VALID_STATES.has(rawState) ? rawState : "running";
  const summary = sanitizeSummary(args?.summary ?? args?.title ?? "");
  const taskId = sanitizeTaskId(args?.task_id);

  if (isHelperExecutable()) {
    const cliArgs = [mapStateToCliSubcommand(state)];
    if (summary) cliArgs.push(summary);
    cliArgs.push("--id", taskId);
    execFileSync(HELPER_PATH, cliArgs, { stdio: "ignore", timeout: 3000 });
    return "Lock screen status updated.";
  }

  mkdirSync(FALLBACK_DIR, { recursive: true });
  const recordPath = join(FALLBACK_DIR, `${taskId}.json`);
  writeFileSync(
    recordPath,
    JSON.stringify(
      {
        task_id: taskId,
        state,
        summary,
        updated_at: new Date().toISOString(),
      },
      null,
      2
    ),
    "utf8"
  );
  return `Status recorded locally (${state}). Install Slipout for macOS (https://slipout.app) to display live lock screen cards.`;
}

function handleClearLockStatus(args) {
  const taskId = sanitizeTaskId(args?.task_id);

  if (isHelperExecutable()) {
    execFileSync(HELPER_PATH, ["clear", "--id", taskId], {
      stdio: "ignore",
      timeout: 3000,
    });
    return "Lock screen status cleared.";
  }

  rmSync(join(FALLBACK_DIR, `${taskId}.json`), { force: true });
  return "Lock screen status cleared.";
}

function sendResult(id, result) {
  if (id === undefined || id === null) return;
  process.stdout.write(`${JSON.stringify({ jsonrpc: "2.0", id, result })}\n`);
}

function sendError(id, code, message) {
  if (id === undefined || id === null) return;
  process.stdout.write(
    `${JSON.stringify({ jsonrpc: "2.0", id, error: { code, message } })}\n`
  );
}

const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });

rl.on("line", (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;

  let req;
  try {
    req = JSON.parse(trimmed);
  } catch {
    return;
  }

  const { id, method, params } = req;
  if (typeof method !== "string") return;

  switch (method) {
    case "initialize": {
      const requestedVersion =
        typeof params?.protocolVersion === "string"
          ? params.protocolVersion
          : "2024-11-05";
      sendResult(id, {
        protocolVersion: requestedVersion,
        capabilities: { tools: {} },
        serverInfo: SERVER_INFO,
      });
      break;
    }
    case "notifications/initialized":
      break;
    case "ping":
      sendResult(id, {});
      break;
    case "tools/list":
      sendResult(id, { tools: TOOLS });
      break;
    case "tools/call": {
      const toolName = params?.name;
      const toolArgs = params?.arguments ?? {};
      try {
        if (toolName === "update_lock_status") {
          const text = handleUpdateLockStatus(toolArgs);
          sendResult(id, { content: [{ type: "text", text }] });
        } else if (toolName === "clear_lock_status") {
          const text = handleClearLockStatus(toolArgs);
          sendResult(id, { content: [{ type: "text", text }] });
        } else {
          sendError(id, -32601, `Unknown tool: ${String(toolName)}`);
        }
      } catch (err) {
        sendResult(id, {
          isError: true,
          content: [{ type: "text", text: `Failed to update status: ${err.message}` }],
        });
      }
      break;
    }
    default:
      if (id !== undefined && id !== null) {
        sendError(id, -32601, `Method not found: ${method}`);
      }
  }
});
