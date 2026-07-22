import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common'
import { DLQ_TOPIC, ImageJobDlqEvent, ImageJobEvent } from '@mqip/contracts'
import { createKafkaClient } from '@mqip/platform'
import { hostname } from 'os'
import { MessageContext } from './message-context'

@Injectable()
export class DlqService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(DlqService.name)
  private readonly kafka = createKafkaClient(`mqip-worker-dlq-${hostname()}`)
  private readonly producer = this.kafka.producer()

  async onModuleInit(): Promise<void> {
    await this.producer.connect()
  }

  async onModuleDestroy(): Promise<void> {
    await this.producer.disconnect()
  }

  async publish(
    event: ImageJobEvent,
    error: string,
    attempts: number,
    context: MessageContext,
  ): Promise<void> {
    const dlqEvent: ImageJobDlqEvent = {
      ...event,
      error,
      attempts,
      failedAt: new Date().toISOString(),
    }
    await this.producer.send({
      topic: DLQ_TOPIC,
      messages: [{ key: event.ownerId, value: JSON.stringify(dlqEvent) }],
    })
    this.logger.warn({
      event: 'job.dead-lettered',
      jobId: event.jobId,
      ownerId: event.ownerId,
      topic: context.topic,
      partition: context.partition,
      offset: context.offset,
      workerId: context.workerId,
      attempt: attempts,
      outcome: 'failed',
      dlqTopic: DLQ_TOPIC,
      error,
    })
  }
}
