import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { Job } from '@mqip/contracts'
import { ImagesModule } from './images/images.module'
import { Init1750000000000 } from './migrations/1750000000000-init'

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST ?? 'localhost',
      port: Number(process.env.DB_PORT ?? 5432),
      username: process.env.DB_USER ?? 'mqip',
      password: process.env.DB_PASSWORD ?? 'mqip',
      database: process.env.DB_NAME ?? 'mqip',
      entities: [Job],
      migrations: [Init1750000000000],
      migrationsRun: true,
      retryAttempts: 30,
      retryDelay: 2000,
    }),
    ImagesModule,
  ],
})
export class AppModule {}
