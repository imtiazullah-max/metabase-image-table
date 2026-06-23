/* eslint-disable no-console, import/no-default-export, @typescript-eslint/no-require-imports */
import { cpSync, existsSync, readFileSync, watch } from "fs";
import { type ServerResponse, createServer } from "http";
import { createRequire } from "module";
import { resolve } from "path";

import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const __require = createRequire(import.meta.url);

function metabaseCopyManifest() {
  return {
    name: "metabase-copy-manifest",
    closeBundle() {
      const manifestSrc = resolve(__dirname, "metabase-plugin.json");
      if (existsSync(manifestSrc)) {
        cpSync(manifestSrc, resolve(__dirname, "dist/metabase-plugin.json"));
      } else {
        throw new Error("metabase-plugin.json missing");
      }
    },
  };
}

const DEV_PORT = 5181;

function metabaseDevServer() {
  const clients = new Set<ServerResponse>();
  let landingPageHtml: string | undefined;
  let server: ReturnType<typeof createServer> | null = null;
  return {
    name: "metabase-dev-server",
    buildStart() {
      if (server) return;
      const distDir = resolve(__dirname, "dist");
      server = createServer((req, res) => {
        const url = req.url ?? "/";
        if (url === "/__sse") {
          res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-cache", Connection: "keep-alive", "Access-Control-Allow-Origin": "*" });
          clients.add(res); req.on("close", () => clients.delete(res)); return;
        }
        if (url === "/") {
          if (!landingPageHtml) {
            try { landingPageHtml = readFileSync(__require.resolve("@metabase/custom-viz/dev-server-landing.html"), "utf-8"); }
            catch { landingPageHtml = "<html><body><p>Dev server running.</p></body></html>"; }
          }
          res.writeHead(200, { "Content-Type": "text/html" }); res.end(landingPageHtml); return;
        }
        res.setHeader("Access-Control-Allow-Origin", "*");
        const { readFile, stat } = require("fs");
        const { join, extname } = require("path");
        const filePath = join(distDir, url);
        if (!filePath.startsWith(distDir)) { res.writeHead(403); res.end("Forbidden"); return; }
        stat(filePath, (err: NodeJS.ErrnoException | null) => {
          if (err) { res.writeHead(404); res.end("Not found"); return; }
          const mime: Record<string, string> = { ".js": "application/javascript", ".json": "application/json", ".svg": "image/svg+xml" };
          readFile(filePath, (e: NodeJS.ErrnoException | null, d: Buffer) => {
            if (e) { res.writeHead(500); res.end(); return; }
            res.writeHead(200, { "Content-Type": mime[extname(filePath)] ?? "application/octet-stream" }); res.end(d);
          });
        });
      });
      server.listen(DEV_PORT, () => console.log(`[custom-viz] Dev server on http://localhost:${DEV_PORT}`));
      const assetsDir = resolve(__dirname, "public/assets");
      if (existsSync(assetsDir)) {
        watch(assetsDir, { recursive: true }, (_e, f) => {
          if (!f) return;
          cpSync(resolve(assetsDir, f), resolve(__dirname, "dist/assets", f));
          for (const c of clients) c.write("data: reload\n\n");
        });
      }
    },
    closeBundle() {
      for (const c of clients) c.write("data: reload\n\n");
      console.log(`[custom-viz] Build complete, notified ${clients.size} client(s)`);
    },
  };
}

const isWatch = process.argv.includes("--watch");

export default defineConfig({
  plugins: [react(), metabaseCopyManifest(), ...(isWatch ? [metabaseDevServer()] : [])],
  resolve: { dedupe: ["react", "react-dom", "react/jsx-runtime"] },
  publicDir: "public",
  define: { "process.env.NODE_ENV": JSON.stringify("production"), "process.env": JSON.stringify({}) },
  build: {
    outDir: "dist",
    lib: { entry: resolve(__dirname, "src/index.tsx"), formats: ["iife"], fileName: () => "index.js", name: "__customVizPlugin__" },
  },
});
