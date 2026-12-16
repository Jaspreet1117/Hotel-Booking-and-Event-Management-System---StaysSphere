require('dotenv').config();
const http = require('http'); // Node.js HTTP module to create the server



const mongoose = require('mongoose'); // mongoose is used for database connection and management


const connectDB = require('./config/db'); // Import the database connection function
const app = require('./app');
const logger = require('./utils/logger'); // Import the logger utility for logging messages
const cors = require('cors');

app.use(cors({
    origin: 'https://hotel-booking-and-event-management-9fml.onrender.com/',
    credentials: true
}));
const PORT = process.env.PORT || 5000;  // Use the PORT from environment variables or default to 5000
let server;
const startServer = async () => {
  await connectDB();

  // Explicitly create Node HTTP server wrapping the Express application
  server = http.createServer(app);

  server.listen(PORT, () => {
    logger.info(`StaySphere HTTP Server running on http://localhost:${PORT}`);
    console.log(`🚀 StaySphere Server running on http://localhost:${PORT}`);
  });
};

const gracefulShutdown = async (signal) => {
  logger.warn(`Received ${signal}. Shutting down gracefully...`);
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await mongoose.connection.close();
  await logger.close();
  process.exit(0);
};

c
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled Promise Rejection', {
    reason: reason instanceof Error ? reason.message : String(reason),
  });
});
process.on('uncaughtException', (err) => {
  logger.error('Uncaught Exception', { message: err.message, stack: err.stack });
  process.exit(1);
});

startServer();
