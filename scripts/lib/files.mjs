import fs from "node:fs";
import path from "node:path";

export function files(dir) {
  return fs.existsSync(dir)
    ? fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
        const file = path.join(dir, e.name);
        return e.isDirectory() ? files(file) : [file];
      })
    : [];
}
