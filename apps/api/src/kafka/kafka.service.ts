import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common'
import { Producer } from 'kafkajs'
import { IMAGE_JOBS_TOPIC, ImageJobEvent, WORKERS_GROUP_ID } from '@mqip/contracts'
import { createKafkaClient, ensureKafkaTopics } from '@mqip/platform'

@Injectable()
export class KafkaService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(KafkaService.name)
  private readonly kafka = createKafkaClient('mqip-api')
  private producer: Producer = this.kafka.producer()

  async onModuleInit() {
    await ensureKafkaTopics(this.kafka)
    await this.producer.connect()
  }

  async onModuleDestroy() {
    await this.producer.disconnect()
  }

  async consumerLag(): Promise<Record<number, number> | null> {
    const admin = this.kafka.admin()
    try {
      await admin.connect()
      const [topicOffsets, groupOffsets] = await Promise.all([
        admin.fetchTopicOffsets(IMAGE_JOBS_TOPIC),
        admin.fetchOffsets({ groupId: WORKERS_GROUP_ID, topics: [IMAGE_JOBS_TOPIC] }),
      ])
      const committed = new Map<number, string>()
      for (const topic of groupOffsets) {
        for (const partition of topic.partitions) {
          committed.set(partition.partition, partition.offset)
        }
      }
      const lag: Record<number, number> = {}
      for (const { partition, offset, low } of topicOffsets) {
        const committedOffset = committed.get(partition)
        const consumedUpTo =
          committedOffset && Number(committedOffset) >= 0 ? Number(committedOffset) : Number(low)
        lag[partition] = Math.max(0, Number(offset) - consumedUpTo)
      }
      return lag
    } catch (err) {
      this.logger.warn(`consumer lag unavailable: ${(err as Error).message}`)
      return null
    } finally {
      await admin.disconnect().catch(() => undefined)
    }
  }

  async publishJob(event: ImageJobEvent): Promise<{ partition: number; offset?: string }> {
    const [meta] = await this.producer.send({
      topic: IMAGE_JOBS_TOPIC,
      messages: [{ key: event.ownerId, value: JSON.stringify(event) }],
    })
    this.logger.log({
      event: 'job.published',
      jobId: event.jobId,
      ownerId: event.ownerId,
      topic: IMAGE_JOBS_TOPIC,
      partition: meta.partition,
      offset: meta.baseOffset,
      outcome: 'queued',
    })
    return { partition: meta.partition, offset: meta.baseOffset }
  }
}
