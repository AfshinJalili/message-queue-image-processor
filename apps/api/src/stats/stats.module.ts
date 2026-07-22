import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { Job } from '@mqip/contracts'
import { KafkaModule } from '../kafka/kafka.module'
import { StatsController } from './stats.controller'
import { StatsService } from './stats.service'

@Module({
  imports: [TypeOrmModule.forFeature([Job]), KafkaModule],
  controllers: [StatsController],
  providers: [StatsService],
})
export class StatsModule {}
