import { spawn } from "node:child_process";
import { copyFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const [label, separator, ...commandParts] = process.argv.slice(2);

if (!label || separator !== "--" || commandParts.length === 0) {
  console.error("Uso: node ./scripts/run-with-log.mjs <label> -- <comando>");
  process.exit(1);
}

const command = commandParts.join(" ");
const pnpmCli = process.env.npm_execpath;
if (!pnpmCli) {
  console.error("Could not resolve the pnpm executable for this script.");
  process.exit(1);
}
const isJavaScriptPnpm = [".js", ".cjs", ".mjs"].includes(path.extname(pnpmCli).toLowerCase());
const start = new Date();
const timestamp = start.toISOString().replace(/[:.]/g, "-");
const logsDir = path.resolve(process.cwd(), "logs");
const logFile = path.join(logsDir, `${label}-${timestamp}.log`);
const latestLogFile = path.join(logsDir, `${label}.latest.log`);

await mkdir(logsDir, { recursive: true });

const lines = [];
const append = (chunk) => {
  const text = chunk.toString();
  lines.push(text);
  return text;
};

const header = [
  `# Task: ${label}`,
  `Started: ${start.toISOString()}`,
  `Command: ${command}`,
  "---",
  "",
].join("\n");

process.stdout.write(`${header}\n`);

const child = spawn(
  isJavaScriptPnpm ? process.execPath : pnpmCli,
  isJavaScriptPnpm ? [pnpmCli, "exec", ...commandParts] : ["exec", ...commandParts],
  {
    cwd: process.cwd(),
    env: process.env,
    shell: false,
    stdio: ["inherit", "pipe", "pipe"],
  },
);

child.stdout.on("data", (chunk) => {
  process.stdout.write(append(chunk));
});

child.stderr.on("data", (chunk) => {
  process.stderr.write(append(chunk));
});

const exitCode = await new Promise((resolve) => {
  child.on("close", (code) => resolve(code ?? 1));
});

const end = new Date();
const footer = [
  "",
  "---",
  `Finished: ${end.toISOString()}`,
  `DurationMs: ${end.getTime() - start.getTime()}`,
  `ExitCode: ${exitCode}`,
  "",
].join("\n");

await writeFile(logFile, `${header}\n${lines.join("")}${footer}`, "utf8");
await copyFile(logFile, latestLogFile);

if (exitCode !== 0) {
  process.exit(exitCode);
}
