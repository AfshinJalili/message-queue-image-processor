import { Injectable, Logger } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { Repository } from 'typeorm'
import { Consumer, Kafka, Producer } from 'kafkajs'
import { hostname } from 'os'
import {
  DLQ_TOPIC,
  IMAGE_JOBS_PARTITIONS,
  IMAGE_JOBS_TOPIC,
  ImageJobDlqEvent,
  ImageJobEvent,
  Job,
  MAX_ATTEMPTS,
  RETRY_BACKOFF_MS,
} from '@mqip/contracts'
import { PipelineService } from './pipeline.service'
import { StorageService } from './storage.service'

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

@Injectable()
export class ConsumerService {
  private readonly logger = new Logger(ConsumerService.name)
  private readonly workerId = hostname()
  private readonly kafka = new Kafka({
    clientId: `mqip-worker-${this.workerId}`,
    brokers: (process.env.KAFKA_BROKERS ?? 'localhost:9092').split(','),
    retry: { retries: 10 },
  })
  private readonly consumer: Consumer = this.kafka.consumer({ groupId: 'image-workers' })
  private readonly producer: Producer = this.kafka.producer()

  exitFn: (code: number) => void = (code) => process.exit(code)

  constructor(
    @InjectRepository(Job) private readonly jobs: Repository<Job>,
    private readonly pipeline: PipelineService,
    private readonly storage: StorageService,
  ) {}

  async start() {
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
    await this.consumer.connect()
    await this.consumer.subscribe({ topic: IMAGE_JOBS_TOPIC })
    this.logger.log(`worker=${this.workerId} consuming ${IMAGE_JOBS_TOPIC}`)
    await this.consumer.run({
      autoCommit: false,
      eachMessage: async ({ topic, partition, message }) => {
        const event = JSON.parse(message.value!.toString()) as ImageJobEvent
        await this.processMessage(event, partition, message.offset)
        await this.consumer.commitOffsets([
          { topic, partition, offset: (Number(message.offset) + 1).toString() },
        ])
        this.logger.log(
          `ack job=${event.jobId} owner=${event.ownerId} partition=${partition} offset=${message.offset} worker=${this.workerId}`,
        )
      },
    })
  }

  async processMessage(event: ImageJobEvent, partition: number, offset: string) {
    const job = await this.jobs.findOneBy({ id: event.jobId })
    if (!job) {
      this.logger.warn(`job=${event.jobId} not found, skipping`)
      return
    }
    if (job.status === 'completed' || job.status === 'rejected' || job.status === 'failed') {
      this.logger.log(
        `job=${event.jobId} already ${job.status} (duplicate delivery), skipping worker=${this.workerId}`,
      )
      return
    }

    for (let attempt = job.attempts + 1; attempt <= MAX_ATTEMPTS; attempt++) {
      await this.jobs.update(job.id, {
        status: 'processing',
        attempts: attempt,
        workerId: this.workerId,
        partition,
        offset,
        processingStartedAt: job.processingStartedAt ?? new Date(),
      })
      this.logger.log(
        `processing job=${event.jobId} owner=${event.ownerId} partition=${partition} offset=${offset} worker=${this.workerId} attempt=${attempt}`,
      )
      try {
        if (event.scenario === 'always-fail') {
          throw new Error('simulated permanent failure (always-fail scenario)')
        }

        const original = await this.storage.getOriginal(event.originalKey)
        const processed = await this.pipeline.process(original)
        const processedKey = `${event.jobId}.webp`
        await this.storage.putProcessed(processedKey, processed)

        if (event.scenario === 'crash-once' && attempt === 1) {
          this.logger.warn(
            `job=${event.jobId} crash-once: exiting after work, before ack worker=${this.workerId}`,
          )
          this.exitFn(1)
          return
        }

        const verdict = await this.pipeline.moderate(event.moderation)
        await this.jobs.update(job.id, {
          status: verdict === 'approved' ? 'completed' : 'rejected',
          processedKey: verdict === 'approved' ? processedKey : null,
          finishedAt: new Date(),
          error: null,
        })
        this.logger.log(
          `job=${event.jobId} ${verdict} worker=${this.workerId} attempt=${attempt}`,
        )
        return
      } catch (err) {
        const error = (err as Error).message
        this.logger.error(
          `job=${event.jobId} attempt=${attempt} failed worker=${this.workerId}: ${error}`,
        )
        if (attempt < MAX_ATTEMPTS) {
          await sleep(RETRY_BACKOFF_MS[attempt - 1] ?? RETRY_BACKOFF_MS.at(-1)!)
          continue
        }
        await this.sendToDlq(event, error, attempt)
        await this.jobs.update(job.id, {
          status: 'failed',
          error,
          finishedAt: new Date(),
        })
        return
      }
    }
  }

  private async sendToDlq(event: ImageJobEvent, error: string, attempts: number) {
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
    this.logger.warn(`job=${event.jobId} sent to DLQ after ${attempts} attempts`)
  }
}
