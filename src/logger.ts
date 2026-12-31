import { pino } from 'pino';
import pinoPretty from 'pino-pretty';

// Not the default destination of pino-pretty: it drops the rest of the output when a pager holds it for minutes.
export const logger = pino(pinoPretty({ colorize: true, destination: process.stdout }));
