export const LogLevel = {
  DEBUG: 0,
  INFO: 1,
  WARN: 2,
  ERROR: 3,
  FATAL: 4
} as const;

export type LogLevel = typeof LogLevel[keyof typeof LogLevel];

export type LogEntry = {
  timestamp: string;
  level: LogLevel;
  message: string;
  context?: any;
};

type LogSubscriber = (entry: LogEntry) => void;

const LevelNames: Record<LogLevel, string> = {
  [LogLevel.DEBUG]: 'DEBUG',
  [LogLevel.INFO]: 'INFO',
  [LogLevel.WARN]: 'WARN',
  [LogLevel.ERROR]: 'ERROR',
  [LogLevel.FATAL]: 'FATAL'
};

class LoggerService {
  private history: LogEntry[] = [];
  private subscribers: Set<LogSubscriber> = new Set();
  
  private log(level: LogLevel, message: string, context?: any) {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      context
    };
    
    this.history.push(entry);
    
    if (this.history.length > 1000) {
      this.history.shift();
    }
    
    this.subscribers.forEach(sub => {
      try {
        sub(entry);
      } catch {
        // Ignore subscriber errors
      }
    });
    
    if (import.meta.env.DEV) {
       const prefix = `[${LevelNames[level]}]`;
       switch(level) {
         case LogLevel.DEBUG: console.debug(prefix, message, context || ''); break;
         case LogLevel.INFO:  console.info(prefix, message, context || ''); break;
         case LogLevel.WARN:  console.warn(prefix, message, context || ''); break;
         case LogLevel.ERROR: 
         case LogLevel.FATAL: console.error(prefix, message, context || ''); break;
       }
    }
  }

  public debug(msg: string, ctx?: any) { this.log(LogLevel.DEBUG, msg, ctx); }
  public info(msg: string, ctx?: any) { this.log(LogLevel.INFO, msg, ctx); }
  public warn(msg: string, ctx?: any) { this.log(LogLevel.WARN, msg, ctx); }
  public error(msg: string, ctx?: any) { this.log(LogLevel.ERROR, msg, ctx); }
  public fatal(msg: string, ctx?: any) { this.log(LogLevel.FATAL, msg, ctx); }
  
  public getHistory() {
    return [...this.history];
  }
  
  public subscribe(fn: LogSubscriber): () => void {
    this.subscribers.add(fn);
    return () => this.subscribers.delete(fn);
  }
  
  public getLevelName(level: LogLevel): string {
    return LevelNames[level];
  }
}

export const Logger = new LoggerService();
