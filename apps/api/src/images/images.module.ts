import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { Job } from '@mqip/contracts'
import { ImagesController } from './images.controller'
import { ImagesService } from './images.service'
import { JobEventsService } from './job-events.service'
import { KafkaModule } from '../kafka/kafka.module'
import { StorageService } from '../storage/storage.service'

@Module({
  imports: [TypeOrmModule.forFeature([Job]), KafkaModule],
  controllers: [ImagesController],
  providers: [ImagesService, JobEventsService, StorageService],
})
export class ImagesModule {}
