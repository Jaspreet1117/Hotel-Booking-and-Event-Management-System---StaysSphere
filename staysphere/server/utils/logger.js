const fs = require('fs');
const path = require('path');

const LOG_DIR = path.join(__dirname, '..', 'logs');

if (!fs.existsSync(LOG_DIR)) {
  fs.mkdirSync(LOG_DIR, { recursive: true });
}

const appStream = fs.createWriteStream(path.join(LOG_DIR, 'app.log'), { flags: 'a' });
const errorStream = fs.createWriteStream(path.join(LOG_DIR, 'error.log'), { flags: 'a' });
const auditStream = fs.createWriteStream(path.join(LOG_DIR, 'audit.log'), { flags: 'a' });

// Prevent stream errors from crashing the process
[appStream, errorStream, auditStream].forEach((stream) => {
  stream.on('error', (err) => {
    console.error('Log stream error:', err.message);
  });
});

const formatEntry = (level, message, meta = {}) => {
  return JSON.stringify({
    timestamp: new Date().toISOString(),
    level,
    message,
    ...meta,
  });
};

const writeLine = (stream, line) => {
  if (!stream.writableEnded) {
    stream.write(Buffer.from(`${line}\n`, 'utf8'));
  }
};

const logger = {
  info(message, meta = {}) {
    const line = formatEntry('INFO', message, meta);
    writeLine(appStream, line);
    if (process.env.NODE_ENV !== 'test') {
      console.log(`[INFO] ${message}`, Object.keys(meta).length ? meta : '');
    }
  },

  warn(message, meta = {}) {
    const line = formatEntry('WARN', message, meta);
    writeLine(appStream, line);
    if (process.env.NODE_ENV !== 'test') {
      console.warn(`[WARN] ${message}`, Object.keys(meta).length ? meta : '');
    }
  },

  error(message, meta = {}) {
    const line = formatEntry('ERROR', message, meta);
    writeLine(appStream, line);
    writeLine(errorStream, line);
    if (process.env.NODE_ENV !== 'test') {
      console.error(`[ERROR] ${message}`, Object.keys(meta).length ? meta : '');
    }
  },

  audit(event, payload = {}) {
    const line = formatEntry('AUDIT', event, payload);
    writeLine(auditStream, line);
  },

  close() {
    return Promise.all(
      [appStream, errorStream, auditStream].map(
        (stream) =>
          new Promise((resolve) => {
            if (stream.writableEnded) return resolve();
            stream.end(resolve);
          })
      )
    );
  },
};

module.exports = logger;
