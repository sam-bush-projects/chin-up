// @vitest-environment node
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { cleanEnv } from "@ai-bootstrap/test-utils";
import { build } from "vite";
import { afterEach, describe, expect, it, vi } from "vitest";
import { unstable_readConfig } from "wrangler";
import { parse } from "yaml";

// The workflow is compared with exact strings on purpose: a change to how the
// site is published has to be made here too.

const webDir = resolve(import.meta.dirname, "..");
const workflowsDir = resolve(webDir, "../../.github/workflows");

/** The files `vite build` (or `vite build --mode <mode>`) makes itself, without `public/`. */
async function builtFiles(mode?: string): Promise<Map<string, string>> {
  // Vitest's NODE_ENV is "test", which would not be the real build.
  vi.stubEnv("NODE_ENV", "production");
  const result = await build({
    root: webDir,
    logLevel: "silent",
    build: { write: false },
    ...(mode ? { mode } : {}),
  });
  const files = new Map<string, string>();
  for (const bundle of [result].flat()) {
    if (!("output" in bundle)) throw new Error("expected a finished build, not a watcher");
    for (const file of bundle.output) {
      const content = file.type === "chunk" ? file.code : file.source;
      files.set(file.fileName, Buffer.from(content).toString("utf8"));
    }
  }
  return files;
}

/** The robots tags in the built page, leaving out comments. */
function robotsTags(files: Map<string, string>): string[] {
  const html = (files.get("index.html") ?? "").replace(/<!--[\s\S]*?-->/g, "");
  return html.match(/<meta[^>]*robots[^>]*>/gi) ?? [];
}

/** The Worker that wrangler itself resolves the settings file to. */
function worker(env: string) {
  const config = unstable_readConfig(
    { config: join(webDir, "wrangler.jsonc"), env },
    { hideWarnings: true },
  );
  return {
    name: config.name,
    routes: config.routes,
    assets: resolve(webDir, config.assets?.directory ?? ""),
  };
}

interface Workflow {
  on: unknown;
  jobs: Record<
    string,
    { steps: { run?: string; env?: Record<string, string> }[]; [key: string]: unknown }
  >;
}

const readWorkflow = (file: string) => readFileSync(join(workflowsDir, file), "utf8");
const publish = () => parse(readWorkflow("publish.yml")) as Workflow;

const CACHE = "Cache-Control: public, max-age=0, must-revalidate, no-transform";
const SECRETS = {
  CLOUDFLARE_API_TOKEN: "${{ secrets.CLOUDFLARE_API_TOKEN }}",
  CLOUDFLARE_ACCOUNT_ID: "${{ secrets.CLOUDFLARE_ACCOUNT_ID }}",
};
// The exact pnpm version in package.json. Node 25 and later don't ship corepack.
const INSTALL_PNPM = `npm install -g "$(node -p 'require("./package.json").packageManager')"`;
const JOBS = [
  {
    id: "test",
    condition: "github.event_name == 'push'",
    buildCommand: "pnpm build",
    deployCommand: 'pnpm exec wrangler deploy --env=""',
  },
  {
    id: "public",
    condition: "github.event_name == 'workflow_dispatch' && github.ref == 'refs/heads/main'",
    buildCommand: "pnpm build --mode public",
    deployCommand: "pnpm exec wrangler deploy --env=public",
  },
];

// Stand-ins that print their arguments, and fail when the first one is $FAILING.
// `node` only reads the pnpm version from package.json, so its stand-in prints a made-up one.
const STUBS = ["npm", "pnpm"]
  .map((name) => `${name}() { echo "call: ${name} $*"; [ "$1" != "$FAILING" ]; }\n`)
  .concat("node() { echo pnpm@0.0.0; }\n")
  .join("");

/**
 * Runs a job's `run:` steps as GitHub does: `bash -e`, in order, up to the first failure, each with
 * only its own `env`. PATH leads nowhere and the tools are stubs, so nothing real can run.
 */
function runJob(id: string, secrets: Record<string, string>, failing = "") {
  const unset = { CLOUDFLARE_API_TOKEN: "", CLOUDFLARE_ACCOUNT_ID: "", BASH_ENV: "" };
  const base = { ...cleanEnv(), ...unset, PATH: "/nonexistent", FAILING: failing };
  let status: number | null = 0;
  let output = "";
  for (const step of publish().jobs[id]?.steps ?? []) {
    if (status !== 0 || !step.run) continue;
    const env: Record<string, string | undefined> = { ...base };
    for (const [key, value] of Object.entries(step.env ?? {})) {
      env[key] = value.replace(
        /\$\{\{ secrets\.(\w+) \}\}/g,
        (_, name: string) => secrets[name] ?? "",
      );
    }
    const script = STUBS + step.run;
    const done = spawnSync("/bin/bash", ["-e", "-c", script], {
      cwd: tmpdir(),
      env,
      encoding: "utf8",
    });
    status = done.status;
    output += done.stdout + done.stderr;
  }
  const calls = [...output.matchAll(/^call: (.*)$/gm)].map((match) => match[1]);
  return { status, output, calls };
}

describe("public-site", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("AC-4: only the test build has noindex, in headers and HTML; both have no-transform", async () => {
    const test = await builtFiles();
    const open = await builtFiles("public");

    expect(test.get("_headers")).toBe(`/*\n  X-Robots-Tag: noindex\n  ${CACHE}\n`);
    expect(open.get("_headers")).toBe(`/*\n  ${CACHE}\n`);

    expect(robotsTags(test)).toEqual(['<meta name="robots" content="noindex">']);
    expect(open.get("index.html")).toContain("<title>");
    expect(robotsTags(open)).toEqual([]);

    // The build makes this file. A leftover hand-written one would only mislead.
    expect(existsSync(join(webDir, "public/_headers")), "public/_headers").toBe(false);
  }, 60_000);

  it("AC-5: the settings file has one Worker for each address", () => {
    const assets = join(webDir, "dist");
    expect(worker("")).toEqual({
      name: "chin-up-test",
      routes: [{ pattern: "chinup-test.samuelbush.me", custom_domain: true }],
      assets,
    });
    expect(worker("public")).toEqual({
      name: "chin-up",
      routes: [{ pattern: "chinup.samuelbush.me", custom_domain: true }],
      assets,
    });
  });

  it("AC-5: publish.yml starts on a push to main and by hand, and has only the two jobs", () => {
    const workflow = publish();
    expect(workflow.on).toEqual({ push: { branches: ["main"] }, workflow_dispatch: null });
    expect(Object.keys(workflow.jobs)).toEqual(["test", "public"]);
    // No workflow-level env or defaults.
    expect(Object.keys(workflow).sort()).toEqual(["jobs", "name", "on", "permissions"]);
  });

  it("AC-5: no other workflow mentions wrangler or the Cloudflare secrets", () => {
    const others = readdirSync(workflowsDir).filter(
      (file) => /\.ya?ml$/.test(file) && file !== "publish.yml",
    );
    expect(others).toContain("ci.yml");
    for (const file of others) {
      // Also the ways to pass on every secret without naming one.
      expect(readWorkflow(file), file).not.toMatch(
        /wrangler|cloudflare|secrets\s*\[|secrets:\s*inherit|toJSON\s*\(\s*secrets/i,
      );
    }
  });

  it.each(JOBS)(
    "AC-5: the $id job runs only when it should, and builds its own site before it deploys",
    ({ id, condition, buildCommand, deployCommand }) => {
      const { steps, ...job } = publish().jobs[id] ?? { steps: [] };
      expect(job.if).toBe(condition);
      // No job-level env, defaults, needs or continue-on-error.
      expect(Object.keys(job).sort()).toEqual([
        "concurrency",
        "environment",
        "if",
        "runs-on",
        "timeout-minutes",
      ]);
      // The environment that only main may use holds the Cloudflare secrets.
      expect(job.environment).toBe("cloudflare");

      // Every step, in order. The exact objects leave no room for an `if`, a
      // `continue-on-error`, a checkout `ref`, or a secret in another step.
      const name: unknown = expect.any(String);
      const checkout: unknown = expect.stringMatching(/^actions\/checkout@/);
      const setupNode: unknown = expect.stringMatching(/^actions\/setup-node@/);
      expect(steps).toEqual([
        { uses: checkout },
        { uses: setupNode, with: { "node-version-file": ".nvmrc" } },
        { name, run: INSTALL_PNPM },
        { name, run: "pnpm install --frozen-lockfile" },
        { name, "working-directory": "packages/web", run: buildCommand },
        { name, env: SECRETS, run: name },
        { name, "working-directory": "packages/web", env: SECRETS, run: deployCommand },
      ]);

      // The check does no build or deploy of its own.
      const check = steps.at(-2)?.run ?? "";
      expect(check).not.toMatch(/wrangler|pnpm|GITHUB_ENV/);
    },
  );

  it.each(JOBS)(
    "AC-8: the $id job publishes nothing after a failed build or without either secret",
    ({ id, buildCommand, deployCommand }) => {
      const set = { CLOUDFLARE_API_TOKEN: "fake-token", CLOUDFLARE_ACCOUNT_ID: "fake-account" }; // credential-scan: allow
      const built = ["npm install -g pnpm@0.0.0", "pnpm install --frozen-lockfile", buildCommand];

      // With nothing wrong the deploy runs, so the cases below can tell.
      const good = runJob(id, set);
      expect(good.status, good.output).toBe(0);
      expect(good.calls).toEqual([...built, deployCommand.replace('""', "")]);

      const bad = {
        "failed build": runJob(id, set, "build"),
        "no token": runJob(id, { ...set, CLOUDFLARE_API_TOKEN: "" }),
        "no account id": runJob(id, { ...set, CLOUDFLARE_ACCOUNT_ID: "" }),
      };
      for (const [why, run] of Object.entries(bad)) {
        expect(run.status, why).not.toBe(0);
        expect(run.calls, why).toEqual(built);
      }

      for (const run of [good, ...Object.values(bad)]) {
        for (const value of Object.values(set)) expect(run.output).not.toContain(value);
      }
    },
    30_000,
  );

  it("AC-5: `pnpm build` is a plain vite build, so --mode reaches Vite", () => {
    const { scripts } = JSON.parse(readFileSync(join(webDir, "package.json"), "utf8")) as {
      scripts: Record<string, string>;
    };
    expect(scripts.build).toBe("vite build");
  });
});
