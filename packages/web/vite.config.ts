import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";
import { defineConfig, type Plugin } from "vite";

// no-transform stops Cloudflare adding its bot-check script to the page.
const CACHE = "Cache-Control: public, max-age=0, must-revalidate, no-transform";

// Not stored on the phone. `sw.js` is the worker itself; dotfiles are left out too.
const NOT_STORED = ["_headers", "link.png", "fonts/OFL.txt", "sw.js"];

const sha256 = (data: string | Buffer) => createHash("sha256").update(data).digest("base64");

/** Writes the files to store, with their fingerprints, as the first line of the built `sw.js`. */
function offlineFiles(): Plugin {
  return {
    name: "offline-files",
    // The finished directory, so the copies from `public/` are in the list.
    writeBundle({ dir }) {
      const files: Record<string, string> = {};
      for (const entry of readdirSync(dir!, { recursive: true, withFileTypes: true })) {
        const file = join(entry.parentPath, entry.name);
        const path = relative(dir!, file).split(sep).join("/");
        const hidden = path.split("/").some((part) => part.startsWith("."));
        if (!entry.isFile() || hidden || NOT_STORED.includes(path)) continue;
        // Cloudflare answers `/index.html` with a redirect, so the page is stored as `/`.
        const address = path === "index.html" ? "/" : `/${path}`;
        files[address] = `sha256-${sha256(readFileSync(file))}`;
      }
      const worker = join(dir!, "sw.js");
      const code = readFileSync(worker, "utf8");
      const hash = sha256(JSON.stringify(files) + code);
      const version = { name: `chin-up-${hash}`, files };
      writeFileSync(worker, `self.VERSION = ${JSON.stringify(version)};\n${code}`);
    },
  };
}

/**
 * Only `vite build --mode public` may be found by search engines. Every other
 * build, a plain one too, asks them to stay away.
 */
export default defineConfig(({ mode }) => {
  const hidden = mode !== "public";
  return {
    build: {
      rolldownOptions: {
        input: {
          index: resolve(import.meta.dirname, "index.html"),
          sw: resolve(import.meta.dirname, "src/sw.ts"),
        },
        // The browser looks for a new worker at one address, so its name has no hash.
        output: {
          entryFileNames: ({ name }) => (name === "sw" ? "sw.js" : "assets/[name]-[hash].js"),
        },
      },
    },
    plugins: [
      offlineFiles(),
      {
        name: "search-engines",
        transformIndexHtml: () =>
          hidden
            ? [{ tag: "meta", attrs: { name: "robots", content: "noindex" }, injectTo: "head" }]
            : [],
        generateBundle() {
          const headers = ["/*", ...(hidden ? ["X-Robots-Tag: noindex"] : []), CACHE];
          this.emitFile({
            type: "asset",
            fileName: "_headers",
            source: `${headers.join("\n  ")}\n`,
          });
        },
      },
    ],
  };
});
