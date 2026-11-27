const crypto = require('crypto');
const logger = require('../utils/logger');

/**
 * Attaches a unique request ID and logs structured HTTP request metrics on finish.
 */
const requestLogger = (req, res, next) => {
  const requestId = req.headers['x-request-id'] || crypto.randomUUID();
  req.requestId = requestId;
  res.setHeader('X-Request-Id', requestId);

  const startNs = process.hrtime.bigint();

  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - startNs) / 1e6;
    const meta = {
      requestId,
      method: req.method,
      path: req.originalUrl,
      statusCode: res.statusCode,
      durationMs: Number(durationMs.toFixed(2)),
      ip: req.ip,
    };

    if (res.statusCode >= 500) {
      logger.error('HTTP Request Error', meta);
    } else if (res.statusCode >= 400) {
      logger.warn('HTTP Request Warning', meta);
    } else {
      logger.info('HTTP Request', meta);
    }
  });

  next();
};

module.exports = requestLogger;
