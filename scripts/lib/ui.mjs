// Terminal messages, questions and safe writes shared by every command.
import fs from "node:fs";
import path from "node:path";
import { createInterface } from "node:readline";
import { styleText } from "node:util";

// How every command is written in help texts and messages.
export const CLI = "npm run rawfeed --";

export const paint = (color, text) => styleText(color, text);
export const ok = (text) => console.log(paint("green", text));
export const warn = (text) => console.log(paint("yellow", text));
export const info = (text) => console.log(paint("cyan", text));

// An expected failure: its message is printed as is, without a stack trace.
export class Fail extends Error {
  constructor(message, { hint, status = 1 } = {}) {
    super(message);
    this.hint = hint;
    this.status = status;
  }
}
export const fail = (message, options) => {
  throw new Fail(message, options);
};

let terminal;
let closed = false;
const lines = [];
const waiting = [];
// Reads one line; null at end of input, so a closed pipe never hangs a question.
export function ask(prompt) {
  if (!terminal) {
    terminal = createInterface({
      input: process.stdin,
      output: process.stdout,
      terminal: process.stdin.isTTY,
    });
    terminal.on("line", (line) =>
      waiting.length ? waiting.shift()(line) : lines.push(line),
    );
    terminal.on("close", () => {
      closed = true;
      for (const resolve of waiting.splice(0)) resolve(null);
    });
    terminal.on("SIGINT", () => {
      warn("\n[!] Operation canceled by user (Ctrl+C).");
      process.exit(130);
    });
  }
  process.stdout.write(prompt);
  if (lines.length) return Promise.resolve(lines.shift());
  if (closed) return Promise.resolve(null);
  return new Promise((resolve) => waiting.push(resolve));
}
export const closeTerminal = () => terminal?.close();

export async function confirm(message, yes) {
  if (yes) return true;
  let answer = await ask(paint("blue", message + " [y/n]: "));
  for (;;) {
    const value = answer?.trim().toLowerCase() ?? "n";
    if (value === "y" || value === "n") return value === "y";
    answer = await ask(paint("yellow", "[!] Please type 'y' or 'n': "));
  }
}

export const read = (file) => fs.readFileSync(file, "utf8");
// Writes through a temporary file, so an interrupted run never leaves half a file.
export function write(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = file + ".tmp-" + process.pid;
  try {
    fs.writeFileSync(tmp, content);
    fs.renameSync(tmp, file);
  } finally {
    fs.rmSync(tmp, { force: true });
  }
}
