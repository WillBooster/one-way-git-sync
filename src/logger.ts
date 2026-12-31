import { pino } from 'pino';
import pinoPretty from 'pino-pretty';

// Not the default destination of pino-pretty: it drops the rest of the output when a pager holds it for minutes.
export const logger = pino(pinoPretty({ colorize: true, destination: process.stdout }));

process.stdout.on('error', (error: NodeJS.ErrnoException) => {
  // The reader has closed the pipe on purpose, e.g., by quitting a pager.
  if (error.code === 'EPIPE') return;

  // Not thrown: `sync` still has to remove the clone.
  process.stderr.write(`Failed to write the output: ${error.message}\n`);
  process.exitCode = 1;
});
