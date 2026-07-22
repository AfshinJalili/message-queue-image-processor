import { Job } from '@mqip/contracts'

type MigrationConstructor = new (...args: never[]) => object

export function createDatabaseOptions(options: {
  migrations?: MigrationConstructor[]
  migrationsRun?: boolean
} = {}) {
  return {
    type: 'postgres' as const,
    host: process.env.DB_HOST ?? 'localhost',
    port: Number(process.env.DB_PORT ?? 5432),
    username: process.env.DB_USER ?? 'mqip',
    password: process.env.DB_PASSWORD ?? 'mqip',
    database: process.env.DB_NAME ?? 'mqip',
    entities: [Job],
    migrations: options.migrations ?? [],
    migrationsRun: options.migrationsRun ?? false,
    retryAttempts: 30,
    retryDelay: 2000,
  }
}
