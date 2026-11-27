const fs = require('fs');
const path = require('path');
const os = require('os');
const mongoose = require('mongoose');
const Property = require('../models/Property');
const Booking = require('../models/Booking');
const User = require('../models/User');
const Review = require('../models/Review');
const asyncHandler = require('../utils/asyncHandler');

const LOG_DIR = path.join(__dirname, '..', 'logs');

const measureEventLoopLag = () =>
  new Promise((resolve) => {
    const start = process.hrtime.bigint();
    setImmediate(() => {
      const lagMs = Number(process.hrtime.bigint() - start) / 1e6;
      resolve(Number(lagMs.toFixed(3)));
    });
  });

const readLastLines = async (filePath, maxLines = 30) => {
  try {
    const buffer = await fs.promises.readFile(filePath);
    const text = buffer.toString('utf8').trim();
    if (!text) return [];
    return text
      .split(/\r?\n/)
      .slice(-maxLines)
      .reverse()
      .map((line) => {
        try {
          return JSON.parse(line);
        } catch {
          return { raw: line };
        }
      });
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }
};

// @desc  System runtime metrics, MongoDB status, and EventEmitter audit logs (Admin)
// @route GET /api/system/metrics
const getSystemMetrics = asyncHandler(async (_req, res) => {
  const [eventLoopLagMs, auditLogs, propCount, bookingCount, userCount, reviewCount] =
    await Promise.all([
      measureEventLoopLag(),
      readLastLines(path.join(LOG_DIR, 'audit.log'), 25),
      Property.countDocuments(),
      Booking.countDocuments(),
      User.countDocuments(),
      Review.countDocuments(),
    ]);

  const mem = process.memoryUsage();
  const dbStates = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };

  res.json({
    success: true,
    data: {
      node: {
        version: process.version,
        platform: `${os.platform()} (${os.arch()})`,
        pid: process.pid,
        uptimeSeconds: Math.round(process.uptime()),
        eventLoopLagMs,
        memoryMB: {
          rss: Math.round(mem.rss / 1024 / 1024),
          heapUsed: Math.round(mem.heapUsed / 1024 / 1024),
          heapTotal: Math.round(mem.heapTotal / 1024 / 1024),
        },
        cpuCores: os.cpus().length,
      },
      database: {
        status: dbStates[mongoose.connection.readyState] || 'unknown',
        host: mongoose.connection.host || 'localhost',
        name: mongoose.connection.name || 'staysphere',
        collections: {
          properties: propCount,
          bookings: bookingCount,
          users: userCount,
          reviews: reviewCount,
        },
      },
      auditLogs,
    },
  });
});

module.exports = { getSystemMetrics };
