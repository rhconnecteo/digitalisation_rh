import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { setTimeout as sleep } from "node:timers/promises";
import process from "node:process";

// Node handles LF and CRLF checkouts alike, including Windows bind mounts.
process.chdir(fileURLToPath(new URL(".", import.meta.url)));
const require = createRequire(import.meta.url);
const marker = "node_modules/.digi-rh-dependencies";
let stopping = false;
let activeChild = null;

function stop() {
  stopping = true;
  if (activeChild && !activeChild.finished) activeChild.child.kill("SIGTERM");
}
process.on("SIGTERM", stop);
process.on("SIGINT", stop);

function manifestHash() {
  return createHash("sha256")
    .update(readFileSync("package.json"))
    .update("\0")
    .update(readFileSync("package-lock.json"))
    .digest("hex");
}

function dependenciesValid() {
  try {
    if (!existsSync("node_modules/vite/bin/vite.js") ||
        !existsSync("node_modules/pdfjs-dist/build/pdf.worker.min.mjs") ||
        !existsSync("node_modules/pdfjs-dist/standard_fonts")) return false;
    for (const name of ["vite", "react", "jspdf", "jspdf-autotable", "pdfjs-dist"]) require.resolve(name);
    return true;
  } catch {
    return false;
  }
}

function launch(command, args) {
  const child = spawn(command, args, { stdio: "inherit" });
  const handle = { child, finished: false, result: null, done: null };
  handle.done = new Promise((resolve) => {
    const finish = (result) => {
      if (handle.finished) return;
      handle.finished = true;
      handle.result = result;
      if (activeChild === handle) activeChild = null;
      resolve(result);
    };
    child.once("error", (error) => finish({ code: 1, error }));
    child.once("exit", (code, signal) => finish({ code, signal }));
  });
  activeChild = handle;
  return handle;
}

async function ensureDependencies(fingerprint) {
  if (existsSync(marker) && readFileSync(marker, "utf8").trim() === fingerprint && dependenciesValid()) return;
  console.log("[Digi RH] Synchronisation des dépendances frontend (npm ci)...");
  const npm = launch("npm", ["ci", "--no-audit", "--no-fund"]);
  const result = await npm.done;
  if (stopping) return;
  if (result.code !== 0) {
    throw new Error(`npm ci a échoué (${result.error?.message ?? result.code ?? result.signal}). Consultez les messages npm ci-dessus.`);
  }
  if (!dependenciesValid()) {
    throw new Error("Installation incomplète : vérifiez les dépendances Vite et pdfjs-dist.");
  }
  writeFileSync(marker, `${fingerprint}\n`);
}

async function main() {
  while (!stopping) {
    const fingerprint = manifestHash();
    await ensureDependencies(fingerprint);
    if (stopping) break;
    if (manifestHash() !== fingerprint) continue;

    console.log("[Digi RH] Démarrage de Vite.");
    const vite = launch(process.execPath, [
      "node_modules/vite/bin/vite.js", "--host", process.env.DIGI_RH_DEV_HOST || "0.0.0.0", "--port", "5173", "--strictPort",
    ]);
    let restart = false;
    while (!stopping && !vite.finished) {
      await sleep(3000);
      if (stopping || vite.finished) break;
      if (manifestHash() !== fingerprint) {
        console.log("[Digi RH] Dépendances modifiées : redémarrage automatique.");
        restart = true;
        vite.child.kill("SIGTERM");
        break;
      }
    }
    const result = await vite.done;
    if (stopping) break;
    if (!restart) {
      throw new Error(`Vite s'est arrêté (${result.error?.message ?? result.code ?? result.signal}).`);
    }
  }
}

try {
  await main();
} catch (error) {
  console.error("[Digi RH]", error.message);
  stop();
  process.exitCode = 1;
  if (activeChild) await activeChild.done;
}
