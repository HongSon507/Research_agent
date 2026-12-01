// Chạy mockup UI (Next.js, cổng 3000) và agent Python (FastAPI, cổng 8000) cùng lúc.
//   node scripts/dev.mjs            → UI + agent  (npm run dev)
//   node scripts/dev.mjs --agent    → chỉ agent   (npm run agent)
// Nếu chưa có .venv, chỉ chạy UI; trang AI Assistant tự chuyển sang chế độ mô phỏng.
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const agentOnly = process.argv.includes("--agent");
const AGENT_PORT = process.env.AGENT_PORT ?? "8000";

const venvPython = [join(root, ".venv", "Scripts", "python.exe"), join(root, ".venv", "bin", "python")].find(existsSync);

const children = [];

function run(name, color, command, args, options = {}) {
  const child = spawn(command, args, { cwd: root, env: { ...process.env, ...options.env }, shell: options.shell ?? false });
  const tag = `\x1b[${color}m[${name}]\x1b[0m `;
  const pipe = (stream, out) =>
    stream.on("data", (buf) => {
      for (const line of buf.toString().split(/\r?\n/)) if (line.trim()) out.write(tag + line + "\n");
    });
  pipe(child.stdout, process.stdout);
  pipe(child.stderr, process.stderr);
  child.on("exit", (code) => {
    process.stdout.write(`${tag}đã dừng (mã ${code ?? "?"})\n`);
    if (options.critical) shutdown(code ?? 0);
  });
  children.push(child);
  return child;
}

function shutdown(code = 0) {
  for (const child of children) if (!child.killed) child.kill();
  process.exit(code);
}
process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));

if (venvPython) {
  run("agent", "35", venvPython, ["-m", "uvicorn", "rexcel_agent.api:app", "--app-dir", "agent", "--port", AGENT_PORT], {
    env: { PYTHONUTF8: "1" },
    critical: agentOnly,
  });
} else {
  const hint =
    "Chưa có .venv nên agent không chạy. Cài: python -m venv .venv && .venv\\Scripts\\pip install -r requirements.txt";
  if (agentOnly) {
    console.error(hint);
    process.exit(1);
  }
  console.warn(`\x1b[33m[agent]\x1b[0m ${hint} (UI vẫn chạy ở chế độ mô phỏng)`);
}

if (!agentOnly) {
  // Một chuỗi lệnh + shell để npm chạy được trên Windows (npm.cmd) mà không bị cảnh báo DEP0190.
  run("ui", "36", "npm --prefix mockup run dev", [], { shell: true, critical: true });
}
