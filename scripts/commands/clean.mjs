import fs from "node:fs";
import { ok, warn } from "../lib/ui.mjs";

export function clean(everything) {
  warn(
    everything
      ? "Cleaning up project directories and files..."
      : "Cleaning cache...",
  );
  const removed = [".cache/rawfeed", "_site"].filter((dir) =>
    fs.existsSync(dir),
  );
  for (const dir of removed)
    fs.rmSync(dir, { recursive: true, force: true });
  if (!removed.length) return console.log("No items to clean.");
  ok("Items successfully removed:");
  for (const dir of removed) console.log("  - " + dir);
}
