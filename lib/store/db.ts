export interface Ejecutor {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<{ rows: T[] }>;
  exec(sql: string): Promise<void>;
}

export interface Db extends Ejecutor {
  transaction<T>(fn: (tx: Ejecutor) => Promise<T>): Promise<T>;
}
