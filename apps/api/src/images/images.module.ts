import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { Job } from '@mqip/contracts'
import { ImagesController } from './images.controller'
import { ImagesService } from './images.service'
import { KafkaService } from '../kafka/kafka.service'
import { StorageService } from '../storage/storage.service'

@Module({
  imports: [TypeOrmModule.forFeature([Job])],
  controllers: [ImagesController],
  providers: [ImagesService, KafkaService, StorageService],
})
export class ImagesModule {}
