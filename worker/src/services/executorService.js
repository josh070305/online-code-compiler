const { spawn } = require("child_process");
const fs = require("fs/promises");
const os = require("os");
const path = require("path");
const env = require("../config/env");

const IMAGE_BY_LANG = {
  js: "occ-runner-node",
  py: "occ-runner-python",
  cpp: "occ-runner-cpp",
};

function runProcess({ command, args = [], cwd, stdin = "", timeoutMs = env.timeoutMs }) {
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

async function runDocker({ image, hostDir, command, stdin = "", timeoutMs = env.timeoutMs }) {
  const args = [
    "run",
    "--rm",
    "--network=none",
    `--memory=${env.memory}`,
    `--cpus=${env.cpus}`,
    "--pids-limit=128",
    "-v",
    `${hostDir}:/workspace`,
    "-w",
    "/workspace",
    image,
    "sh",
    "-c",
    command,
  ];

  return runProcess({ command: "docker", args, stdin, timeoutMs });
}

async function executeWithDocker(language, dir, stdin = "") {
  if (language === "js") {
    return runDocker({ image: IMAGE_BY_LANG.js, hostDir: dir, command: "node main.js", stdin });
  }

  if (language === "py") {
    return runDocker({ image: IMAGE_BY_LANG.py, hostDir: dir, command: "python main.py", stdin });
  }

  const compile = await runDocker({
    image: IMAGE_BY_LANG.cpp,
    hostDir: dir,
    command: "g++ -std=c++17 -O2 main.cpp -o main",
    timeoutMs: env.timeoutMs,
  });

  if (compile.exitCode !== 0) {
    return {
      ...compile,
      compileError: true,
    };
  }

  return runDocker({ image: IMAGE_BY_LANG.cpp, hostDir: dir, command: "./main", stdin });
}

async function executeWithLocal(language, dir, stdin = "") {
  if (language === "js") {
    return runProcess({ command: env.localNodeCmd, args: ["main.js"], cwd: dir, stdin });
  }

  if (language === "py") {
    return runProcess({ command: env.localPythonCmd, args: ["main.py"], cwd: dir, stdin });
  }

  const outputBinary = process.platform === "win32" ? "main.exe" : "main";
  const compile = await runProcess({
    command: env.localCppCmd,
    args: ["-std=c++17", "-O2", "main.cpp", "-o", outputBinary],
    cwd: dir,
    timeoutMs: env.timeoutMs,
  });

  if (compile.exitCode !== 0) {
    return {
      ...compile,
      compileError: true,
    };
  }

  const runCommand = process.platform === "win32" ? path.join(dir, outputBinary) : `./${outputBinary}`;
  return runProcess({ command: runCommand, cwd: dir, stdin });
}

async function executeCode(language, code, stdin = "") {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "occ-run-"));

  try {
    if (language === "js") {
      await fs.writeFile(path.join(dir, "main.js"), code, "utf8");
    } else if (language === "py") {
      await fs.writeFile(path.join(dir, "main.py"), code, "utf8");
    } else if (language === "cpp") {
      await fs.writeFile(path.join(dir, "main.cpp"), code, "utf8");
    } else {
      throw new Error("Unsupported language");
    }

    if (env.executorMode === "local") {
      return executeWithLocal(language, dir, stdin);
    }

    return executeWithDocker(language, dir, stdin);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
}

module.exports = { executeCode };
