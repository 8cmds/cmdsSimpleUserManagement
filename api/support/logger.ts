import { createLogger, transports, format } from 'winston';
import path from 'path';
import fs from 'fs';

const logsDir = path.join(process.cwd(), 'api', 'logs');
fs.mkdirSync(logsDir, { recursive: true });

export const testLogger = createLogger({
  level: 'http',
  levels: { error: 0, warn: 1, info: 2, http: 3, debug: 4 },
  format: format.combine(
    format.timestamp({ format: 'HH:mm:ss.SSS' }),
    format.printf(({ timestamp, level, message }) => `${timestamp} [${level.toUpperCase().padEnd(5)}] ${message}`),
  ),
  transports: [
    new transports.File({
      filename: path.join(logsDir, 'requests.log'),
      options: { flags: 'w' },
    }),
  ],
});
