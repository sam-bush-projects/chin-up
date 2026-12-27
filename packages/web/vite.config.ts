import { defineConfig } from "vite";

// no-transform stops Cloudflare adding its bot-check script to the page.
const CACHE = "Cache-Control: public, max-age=0, must-revalidate, no-transform";

/**
 * Only `vite build --mode public` may be found by search engines. Every other
 * build, a plain one too, asks them to stay away.
 */
export default defineConfig(({ mode }) => {
  const hidden = mode !== "public";
  return {
    plugins: [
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
