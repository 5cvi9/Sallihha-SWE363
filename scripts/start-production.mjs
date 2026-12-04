
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";

const publicPort = process.env.PORT || "3000";
const backendPort = "5001";

let frontend;
let stopping = false;

const backend = spawn(process.execPath, ["index.js"], {
    cwd: new URL("../server/", import.meta.url),
    env: {
        ...process.env,
        PORT: backendPort,
        NODE_ENV: "production",
    },
    stdio: "inherit",
});

function shutdown(code = 0) {
    if (stopping) return;
    stopping = true;

    backend.kill("SIGTERM");
    frontend?.kill("SIGTERM");

    process.exitCode = code;
}

function monitor(child, name) {
    child.on("error", () => {
        console.error(`${name} failed to start.`);
        shutdown(1);
    });

    child.on("exit", (code) => {
        if (!stopping) {
            console.error(`${name} stopped unexpectedly.`);
            shutdown(code || 1);
        }
    });
}

monitor(backend, "Backend");

process.on("SIGINT", () => shutdown());
process.on("SIGTERM", () => shutdown());

async function startFrontend() {
    for (let attempt = 0; attempt < 60; attempt++) {
        if (stopping) return;

        try {
            const response = await fetch(
                `http://127.0.0.1:${backendPort}/api/health`,
                { signal: AbortSignal.timeout(2000) }
            );

            if (response.ok && !stopping) {
                console.log("Backend is ready.");

                frontend = spawn(
                    process.execPath,
                    [".output/server/index.mjs"],
                    {
                        cwd: new URL("../", import.meta.url),
                        env: {
                            ...process.env,
                            PORT: publicPort,
                            HOST: "0.0.0.0",
                            NODE_ENV: "production",
                        },
                        stdio: "inherit",
                    }
                );

                monitor(frontend, "Frontend");
                return;
            }
        } catch {
            // Wait for the backend to become available.
        }

        await delay(1000);
    }

    console.error("Backend health check timed out.");
    shutdown(1);
}

await startFrontend();
