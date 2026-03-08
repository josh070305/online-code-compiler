const { spawn } = require("child_process");

function runCommand(args) {
  return new Promise((resolve, reject) => {
    const child = spawn("docker", args, { stdio: "inherit" });
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`docker ${args.join(" ")} failed with ${code}`));
    });
  });
}

async function ensureImage(tag, context) {
  try {
    await runCommand(["image", "inspect", tag]);
    return;
  } catch (_error) {
    await runCommand(["build", "-t", tag, context]);
  }
}

async function ensureRunnerImages() {
  await ensureImage("occ-runner-node", "/runner-images/node");
  await ensureImage("occ-runner-python", "/runner-images/python");
  await ensureImage("occ-runner-cpp", "/runner-images/cpp");
}

module.exports = { ensureRunnerImages };
