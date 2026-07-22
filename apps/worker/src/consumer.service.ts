import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common'
import { IMAGE_JOBS_TOPIC, ImageJobEvent, WORKERS_GROUP_ID } from '@mqip/contracts'
import { createKafkaClient, ensureKafkaTopics } from '@mqip/platform'
import { Consumer } from 'kafkajs'
import { hostname } from 'os'
import { JobProcessorService } from './job-processor.service'

@Injectable()
export class ConsumerService implements OnModuleDestroy {
  private readonly logger = new Logger(ConsumerService.name)
  private readonly workerId = hostname()
  private readonly kafka = createKafkaClient(`mqip-worker-${this.workerId}`)
  private readonly consumer: Consumer = this.kafka.consumer({ groupId: WORKERS_GROUP_ID })

  constructor(private readonly jobProcessor: JobProcessorService) {}

  async start(): Promise<void> {
    await ensureKafkaTopics(this.kafka)
    await this.consumer.connect()
    await this.consumer.subscribe({ topic: IMAGE_JOBS_TOPIC })
    this.logger.log({
      event: 'consumer.started',
      topic: IMAGE_JOBS_TOPIC,
      workerId: this.workerId,
      outcome: 'ready',
    })
    await this.consumer.run({
      autoCommit: false,
      eachMessage: async ({ topic, partition, message }) => {
        const event = JSON.parse(message.value!.toString()) as ImageJobEvent
        const context = { topic, partition, offset: message.offset, workerId: this.workerId }
        const result = await this.jobProcessor.process(event, context)
        await this.consumer.commitOffsets([
          { topic, partition, offset: (Number(message.offset) + 1).toString() },
        ])
        this.logger.log({
          event: 'job.acknowledged',
          jobId: event.jobId,
          ownerId: event.ownerId,
          topic,
          partition,
          offset: message.offset,
          workerId: this.workerId,
          attempt: result.attempt,
          outcome: 'offset-committed',
          processingOutcome: result.outcome,
        })
      },
    })
  }

  async onModuleDestroy(): Promise<void> {
    await this.consumer.disconnect()
  }
}
