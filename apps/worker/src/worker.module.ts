import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { Job } from '@mqip/contracts'
import { createDatabaseOptions } from '@mqip/platform'
import { ConsumerService } from './consumer.service'
import { DlqService } from './dlq.service'
import { JobProcessorService } from './job-processor.service'
import { PipelineService } from './pipeline.service'
import { ProcessTerminator } from './process-terminator.service'
import { RetryDelayService } from './retry-delay.service'
import { ScenarioPolicyService } from './scenario-policy.service'
import { StorageService } from './storage.service'

@Module({
  imports: [
    TypeOrmModule.forRoot(createDatabaseOptions()),
    TypeOrmModule.forFeature([Job]),
  ],
  providers: [
    ConsumerService,
    DlqService,
    JobProcessorService,
    PipelineService,
    ProcessTerminator,
    RetryDelayService,
    ScenarioPolicyService,
    StorageService,
  ],
})
export class WorkerModule {}
