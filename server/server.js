const config = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const { createApp } = require('./app');
const { getLogger } = require('./utils/logger');

const logger = getLogger('server');

async function startServer() {
  await connectDB();

  const app = createApp();
  const port = parseInt(process.env.PORT || String(config.PORT || 5000), 10);

  const server = app.listen(port, () => {
    logger.info(`Plant Care AI Server running on http://localhost:${port}`);
  });

  const shutdown = async (signal) => {
    logger.info(`Received ${signal}, shutting down gracefully...`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer();
