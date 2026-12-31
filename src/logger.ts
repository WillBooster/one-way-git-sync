import { pino } from 'pino';
import pinoPretty from 'pino-pretty';

/** Writes synchronously, because the process exits right after the last message, even while a pager holds the output. */
export const logger = pino(pinoPretty({ colorize: true, sync: true }));
