const stamp = () => new Date().toISOString();
const log = (level) => (...a) => console[level === 'error' ? 'error' : 'log'](`[${stamp()}] ${level.toUpperCase()}`, ...a);
export const logger = { info: log('info'), warn: log('warn'), error: log('error'), debug: log('debug') };
