const { spawn } = require("child_process");
const fs = require("fs/promises");
const os = require("os");
const path = require("path");
const env = require("../config/env");

const DEFAULT_TIMEOUT_MS = 3000;

function runProcess({ command, args = [], cwd, stdin = "", timeoutMs = DEFAULT_TIMEOUT_MS }) {
  const startedAt = Date.now();
  const child = spawn(command, args, {
    cwd,
    stdio: "pipe",
    shell: false,
  });

  let stdout = "";
  let stderr = "";
  let timedOut = false;

  child.stdout.on("data", (chunk) => {
    stdout += chunk.toString();
  });

  child.stderr.on("data", (chunk) => {
    stderr += chunk.toString();
  });

  if (stdin) child.stdin.write(stdin);
  child.stdin.end();

  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill("SIGKILL");
    }, timeoutMs);

    child.on("error", (error) => {
      clearTimeout(timer);
      reject(error);
    });

    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({
        stdout,
        stderr,
        exitCode: code ?? -1,
        timedOut,
        timeMs: Date.now() - startedAt,
      });
    });
  });
}

async function executeCode(language, code, stdin = "", timeoutMs = DEFAULT_TIMEOUT_MS) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "occ-inline-"));

  try {
    if (language === "js") {
      await fs.writeFile(path.join(dir, "main.js"), code, "utf8");
      return runProcess({ command: env.localNodeCmd, args: ["main.js"], cwd: dir, stdin, timeoutMs });
    }

    if (language === "py") {
      await fs.writeFile(path.join(dir, "main.py"), code, "utf8");
      return runProcess({ command: env.localPythonCmd, args: ["main.py"], cwd: dir, stdin, timeoutMs });
    }

    if (language === "cpp") {
      await fs.writeFile(path.join(dir, "main.cpp"), code, "utf8");
      const outputBinary = process.platform === "win32" ? "main.exe" : "main";

      const compile = await runProcess({
        command: env.localCppCmd,
        args: ["-std=c++17", "-O2", "main.cpp", "-o", outputBinary],
        cwd: dir,
        timeoutMs,
      });

      if (compile.exitCode !== 0) {
        return { ...compile, compileError: true };
      }

      const runCommand = process.platform === "win32" ? path.join(dir, outputBinary) : `./${outputBinary}`;
      return runProcess({ command: runCommand, cwd: dir, stdin, timeoutMs });
    }

    throw new Error("Unsupported language");
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
}

module.exports = { executeCode };
