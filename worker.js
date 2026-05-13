const dotenv = require("dotenv");

dotenv.config();

const connectDB = require("./config/db");
const { createWorkers, closeWorkers } = require("./queues/workers");

const shutdown = async (signal) => {
  console.log(`Worker received ${signal}, closing…`);
  try {
    await closeWorkers();
  } catch (e) {
    console.error(e);
  }
  process.exit(0);
};

const start = async () => {
  if (!process.env.REDIS_URL) {
    console.error("REDIS_URL is required for the worker process.");
    process.exit(1);
  }
  await connectDB();
  createWorkers();
};

["SIGINT", "SIGTERM"].forEach((sig) => {
  process.on(sig, () => {
    shutdown(sig);
  });
});

start().catch((err) => {
  console.error("Worker failed to start:", err);
  process.exit(1);
});
