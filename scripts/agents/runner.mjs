// Runs an AI coding CLI (Claude Code, Codex or OpenCode) in non-interactive mode.
// The agent gets no tools: rawfeed-11ty sends everything and writes the files itself.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fail, paint } from "../lib/ui.mjs";

export const NAMES = ["claude", "codex", "opencode"];
export const TITLES = {
  claude: "Claude Code",
  codex: "Codex",
  opencode: "OpenCode",
};
const INSTALL = {
  claude: "https://code.claude.com/docs",
  codex: "https://developers.openai.com/codex/cli",
  opencode: "https://opencode.ai/docs",
};
export const LOGIN = {
  claude: "claude auth login",
  codex: "codex login",
  opencode: "opencode auth login",
};
export const EFFORTS = ["low", "medium", "high"];
export const DEFAULT_EFFORT = "medium";
// Claude Code cannot list its models; these aliases always point to the latest.
const CLAUDE_MODELS = [
  { id: "haiku", note: "fastest and cheapest (default)" },
  { id: "sonnet", note: "balanced" },
  { id: "opus", note: "most capable" },
  { id: "fable", note: "most capable, highest cost" },
];
const CODEX_DEFAULT = "gpt-6-luna";
const QUOTA =
  /usage limit|limit reached|reached your (?:usage )?limit|hit your (?:usage )?limit|quota|rate[ _-]?limit|too many requests|\b429\b|credit balance|insufficient (?:balance|credits?|funds)|out of credits/i;
const AUTH =
  /not logged in|please (?:run )?\/?login|claude auth login|codex login|opencode auth login|\b401\b|unauthori[sz]ed|authentication (?:failed|required|error)|invalid api key|missing api key|no api key|not authenticated|login required/i;
const OPENCODE_MESSAGE =
  "Follow the instructions in the attached file. Reply only with the translated " +
  "file between the RAWFEED_TRANSLATION markers. Do not use tools.";

export class AgentError extends Error {
  constructor(message, kind = "other") {
    super(message);
    this.kind = kind;
  }
}

export function available(name) {
  return (process.env.PATH || "").split(path.delimiter).some((dir) => {
    const file = path.join(dir, name);
    try {
      fs.accessSync(file, fs.constants.X_OK);
      return fs.statSync(file).isFile();
    } catch {
      return false;
    }
  });
}

function capture(program, argv, options = {}) {
  const result = spawnSync(program, argv, {
    encoding: "utf8",
    input: "",
    maxBuffer: 16 * 1024 * 1024,
    ...options,
  });
  if (result.error) return null;
  return {
    out: result.stdout || "",
    err: result.stderr || "",
    status: result.status,
    ok: result.status === 0,
  };
}

const isFree = (id) => /-free$/.test(id || "");

// Models of an agent as [{ id, note, free }], or null when they cannot be read.
export function models(name) {
  if (name === "claude") return CLAUDE_MODELS;
  if (name === "codex") {
    const result = capture("codex", ["debug", "models"]);
    if (!result?.ok) return null;
    try {
      const data = JSON.parse(result.out);
      return (data.models || data)
        .filter((m) => m?.slug && m.visibility !== "hide")
        .sort((a, b) => (a.priority || 0) - (b.priority || 0))
        .map((m) => {
          const efforts = (m.supported_reasoning_levels || [])
            .map((level) => level.effort)
            .filter((effort) => EFFORTS.includes(effort));
          const note = [
            m.display_name,
            efforts.length ? "effort: " + efforts.join(", ") : null,
          ]
            .filter(Boolean)
            .join(" - ");
          return { id: m.slug, note };
        });
    } catch {
      return null;
    }
  }
  const result = capture("opencode", ["models"]);
  if (!result?.ok) return null;
  const ids = result.out
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => /^[\w.@-]+\/\S+$/.test(line));
  return ids.length
    ? ids.map((id) => ({
        id,
        note: isFree(id) ? "free" : "",
        free: isFree(id),
      }))
    : null;
}

// The light model used without --model; undefined when OpenCode has no free one.
export function defaultModel(name) {
  if (name === "claude") return "haiku";
  if (name === "codex")
    return (
      models("codex")?.find((m) => m.id.includes("luna"))?.id || CODEX_DEFAULT
    );
  return models("opencode")?.find((m) => m.free)?.id;
}

const env = (name) => Boolean(process.env[name]?.trim());
// true, false, or null when it cannot be known (the run itself will tell).
export function loggedIn(name, model) {
  if (name === "claude") {
    if (env("ANTHROPIC_API_KEY")) return true;
    const result = capture("claude", ["auth", "status"]);
    try {
      return result ? JSON.parse(result.out).loggedIn === true : null;
    } catch {
      return null;
    }
  }
  if (name === "codex") {
    if (env("CODEX_API_KEY") || env("OPENAI_API_KEY")) return true;
    const result = capture("codex", ["login", "status"]);
    return result ? result.ok : null;
  }
  if (isFree(model)) return true; // the free models of OpenCode need no account
  const provider = String(model || "").split("/")[0];
  const result = capture("opencode", ["auth", "list"]);
  if (!result || !provider) return null;
  return result.out.toLowerCase().includes(provider.toLowerCase());
}

function command(name, { instructions, message, model, effort, cwd }) {
  const modelArgs = model ? ["--model", model] : [];
  if (name === "claude")
    return {
      argv: [
        "-p",
        "--output-format",
        "text",
        "--system-prompt",
        instructions,
        "--tools",
        "",
        "--disallowedTools",
        "mcp__*",
        ...modelArgs,
        ...(effort ? ["--effort", effort] : []),
      ],
      input: message,
    };
  if (name === "codex") {
    const output = path.join(cwd, "answer.md");
    return {
      argv: [
        "exec",
        "--sandbox",
        "read-only",
        "--skip-git-repo-check",
        "--ephemeral",
        "--output-last-message",
        output,
        ...modelArgs,
        ...(effort
          ? ["-c", "model_reasoning_effort=" + JSON.stringify(effort)]
          : []),
        "-",
      ],
      input: instructions + "\n\n" + message,
      output,
    };
  }
  // The effort is not passed: many OpenCode models have no reasoning levels.
  const request = path.join(cwd, "request.md");
  fs.writeFileSync(request, instructions + "\n\n" + message);
  return {
    argv: [
      "run",
      "--agent",
      "plan",
      "--file",
      request,
      ...modelArgs,
      OPENCODE_MESSAGE,
    ],
    input: "",
  };
}

// The text of the final answer. Throws AgentError when the CLI fails.
export function call(name, request) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "rawfeed-ai-"));
  try {
    const { argv, input, output } = command(name, { ...request, cwd });
    const result = capture(name, argv, { input, cwd });
    if (!result) throw new AgentError(name + " was not found on the PATH");
    if (!result.ok) {
      const detail = [result.err, result.out]
        .map((text) => text.trim())
        .filter(Boolean)
        .join("\n");
      throw new AgentError(
        `${name} exited with status ${result.status}: ${detail.split("\n").slice(-5).join("\n")}`,
        QUOTA.test(detail) ? "quota" : AUTH.test(detail) ? "auth" : "other",
      );
    }
    return output && fs.existsSync(output)
      ? fs.readFileSync(output, "utf8")
      : result.out;
  } finally {
    fs.rmSync(cwd, { recursive: true, force: true });
  }
}

export function checkAgent(value) {
  const name = String(value || "")
    .trim()
    .toLowerCase();
  if (!name) fail("Choose the AI agent with -a " + NAMES.join("|"));
  if (!NAMES.includes(name))
    fail(`Unknown AI agent "${value}". Use: ${NAMES.join(", ")}`);
  if (!available(name))
    fail(
      `${TITLES[name]} (${name}) is not installed or not on the PATH. See ${INSTALL[name]}`,
    );
  return name;
}

// ai -a <agent> -lm: what --model accepts.
export function listModels(value) {
  const name = checkAgent(value);
  const list = models(name);
  if (!list)
    fail(
      `Could not read the models of ${TITLES[name]}. Is it logged in? Try: ${LOGIN[name]}`,
    );
  const preferred = defaultModel(name);
  console.log(paint("bold", `\nModels of ${TITLES[name]} (use with -m):`));
  for (const model of list) {
    const mark = model.id === preferred ? paint("green", "*") : " ";
    console.log(`  ${mark} ${model.id}${model.note ? "  " + model.note : ""}`);
  }
  console.log("\n  * default when -m is not given");
  if (name === "claude")
    console.log("  Full model names are accepted too (e.g. claude-haiku-5-5).");
  if (name === "opencode") console.log("  -e/--effort is not used with OpenCode.");
}

export function status() {
  console.log(paint("bold", "\nAI agents for translation:"));
  for (const name of NAMES) {
    const title = TITLES[name].padEnd(12);
    if (!available(name)) {
      console.log(
        `  ${paint("red", "x")} ${title} not installed - ${INSTALL[name]}`,
      );
      continue;
    }
    const model = defaultModel(name);
    const login = loggedIn(name, model);
    const state =
      login === true
        ? paint("green", "logged in")
        : login === false
          ? paint("red", "not logged in - run: " + LOGIN[name])
          : paint("yellow", "login unknown");
    const effort = name === "opencode" ? "" : " / " + DEFAULT_EFFORT;
    console.log(
      `  ${paint("green", "+")} ${title} ${state}  (default: ${model || "none, use -m"}${effort})`,
    );
  }
}
