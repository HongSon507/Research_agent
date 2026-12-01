// Xuất dữ liệu mẫu từ mockup/src/mock/data.ts sang agent/data/portfolio.json
// để agent Python dùng chung một bộ dữ liệu với UI.
// Chạy từ thư mục gốc repo: node agent/scripts/export_mock_data.mjs
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..", "..");
const outDir = mkdtempSync(join(tmpdir(), "rexcel-mock-"));
try {
  const tsc = join(root, "mockup", "node_modules", "typescript", "bin", "tsc");
  try {
    execFileSync(process.execPath, [tsc, "mockup/src/mock/data.ts", "mockup/src/types/rexcel.ts",
      "--outDir", outDir, "--rootDir", "mockup/src", "--module", "commonjs",
      "--target", "es2022", "--skipLibCheck"], { cwd: root, stdio: "pipe" });
  } catch {
    // tsc báo lỗi alias "@/types" nhưng vẫn sinh JS (import chỉ dùng cho kiểu), nên bỏ qua.
  }
  const data = createRequire(import.meta.url)(join(outDir, "mock", "data.js"));
  const out = { generatedFrom: "mockup/src/mock/data.ts", users: data.INITIAL_USERS, projects: data.INITIAL_PROJECTS };
  mkdirSync(join(root, "agent", "data"), { recursive: true });
  writeFileSync(join(root, "agent", "data", "portfolio.json"), JSON.stringify(out, null, 2) + "\n");
  console.log(`Đã xuất ${out.users.length} người dùng, ${out.projects.length} đề tài → agent/data/portfolio.json`);
} finally {
  rmSync(outDir, { recursive: true, force: true });
}
