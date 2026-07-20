import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { Job } from '@mqip/contracts'
import { ConsumerService } from './consumer.service'
import { PipelineService } from './pipeline.service'
import { StorageService } from './storage.service'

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
      retryAttempts: 30,
      retryDelay: 2000,
    }),
    TypeOrmModule.forFeature([Job]),
  ],
  providers: [ConsumerService, PipelineService, StorageService],
})
export class WorkerModule {}
