import winston from 'winston';
import fs from 'fs';
import path from 'path';

const LOG_DIR = path.join('e2e', 'reports', 'logs');

const fileFormat = winston.format.combine(
  winston.format.timestamp({ format: 'HH:mm:ss.SSS' }),
  winston.format.printf(({ timestamp, level, message, scenario: _s, ...rest }) => {
    const extra =
      Object.keys(rest).length > 0 ? ` | ${JSON.stringify(rest)}` : '';
    return `${String(timestamp)} ${level.toUpperCase().padEnd(5)} ${String(message)}${extra}`;
  })
);

const consoleFormat = winston.format.combine(
  winston.format.colorize(),
  winston.format.timestamp({ format: 'HH:mm:ss.SSS' }),
  winston.format.printf(
    ({ timestamp, level, message }) => `${String(timestamp)} ${level} ${String(message)}`
  )
);

export interface ScenarioLogger {
  logger: winston.Logger;
  filePath: string;
}

export function createScenarioLogger(scenarioName: string): ScenarioLogger {
  fs.mkdirSync(LOG_DIR, { recursive: true });

  const safe     = scenarioName.replace(/[^a-z0-9]/gi, '_').toLowerCase().slice(0, 60);
  const filePath = path.join(LOG_DIR, `${safe}_${Date.now()}.log`);

  const logger = winston.createLogger({
    level: process.env.E2E_LOG_LEVEL ?? 'debug',
    defaultMeta: { scenario: scenarioName.slice(0, 60) },
    transports: [
      new winston.transports.File({ filename: filePath, format: fileFormat }),
      new winston.transports.Console({
        level: process.env.E2E_LOG === 'true' ? 'debug' : 'warn',
        format: consoleFormat,
      }),
    ],
  });

  logger.info(`▶ Scenario start: "${scenarioName}"`);
  return { logger, filePath };
}
