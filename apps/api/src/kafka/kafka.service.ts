import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common'
import { Kafka, Producer } from 'kafkajs'
import {
  DLQ_TOPIC,
  IMAGE_JOBS_PARTITIONS,
  IMAGE_JOBS_TOPIC,
  ImageJobEvent,
} from '@mqip/contracts'

@Injectable()
export class KafkaService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(KafkaService.name)
  private readonly kafka = new Kafka({
    clientId: 'mqip-api',
    brokers: (process.env.KAFKA_BROKERS ?? 'localhost:9092').split(','),
    retry: { retries: 10 },
  })
  private producer: Producer = this.kafka.producer()

  async onModuleInit() {
    const admin = this.kafka.admin()
    await admin.connect()
    await admin.createTopics({
      topics: [
        { topic: IMAGE_JOBS_TOPIC, numPartitions: IMAGE_JOBS_PARTITIONS },
        { topic: DLQ_TOPIC, numPartitions: 1 },
      ],
      waitForLeaders: true,
    })
    await admin.disconnect()
    await this.producer.connect()
  }

  async onModuleDestroy() {
    await this.producer.disconnect()
  }

  async publishJob(event: ImageJobEvent): Promise<{ partition: number; offset?: string }> {
    const [meta] = await this.producer.send({
      topic: IMAGE_JOBS_TOPIC,
      messages: [{ key: event.ownerId, value: JSON.stringify(event) }],
    })
    this.logger.log(
      `published job=${event.jobId} owner=${event.ownerId} topic=${IMAGE_JOBS_TOPIC} partition=${meta.partition} offset=${meta.baseOffset}`,
    )
    return { partition: meta.partition, offset: meta.baseOffset }
  }
}
