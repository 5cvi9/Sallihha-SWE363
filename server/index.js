import "dotenv/config";
import app from "./app.js";
import { connectDB } from "./config/db.js";

const PORT = process.env.PORT || 5001;

async function startServer() {
    try {
        await connectDB();

        const server = app.listen(PORT, () => {
            console.log(
                `Sallihha API running on http://localhost:${PORT}`
            );
        });

        server.on("error", (error) => {
            console.error("Server startup failed:", error.code);
            process.exit(1);
        });
    } catch (error) {
        console.error("Error type:", error.name);
        console.error("Error code:", error.code);
        console.error("Topology:", error.reason?.type);

        for (const server of error.reason?.servers?.values() || []) {
            console.error("Connection details:", {
                type: server.type,
                errorName: server.error?.name,
                errorCode: server.error?.code,
                cause: server.error?.cause?.code,
            });
        }

        process.exit(1);
    }
}

startServer();
