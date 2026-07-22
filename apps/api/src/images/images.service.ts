import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { Repository } from 'typeorm'
import { randomUUID } from 'crypto'
import sharp from 'sharp'
import {
  FailureScenario,
  ImageJobEvent,
  Job,
  MAX_PIXELS,
  MAX_UPLOAD_BYTES,
  ModerationChoice,
  ORIGINALS_BUCKET,
  PROCESSED_BUCKET,
} from '@mqip/contracts'
import { KafkaService } from '../kafka/kafka.service'
import { StorageService } from '../storage/storage.service'
import { detectImageType } from './validation'

const EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

export interface UploadInput {
  buffer: Buffer
  ownerId: string
  scenario: FailureScenario
  moderation: ModerationChoice
}

@Injectable()
export class ImagesService {
  private readonly logger = new Logger(ImagesService.name)

  constructor(
    @InjectRepository(Job) private readonly jobs: Repository<Job>,
    private readonly kafka: KafkaService,
    private readonly storage: StorageService,
  ) {}

  async upload(input: UploadInput): Promise<{ jobId: string }> {
    const { buffer, ownerId, scenario, moderation } = input
    if (buffer.length > MAX_UPLOAD_BYTES) {
      throw new BadRequestException('file exceeds 10MB limit')
    }
    const contentType = detectImageType(buffer)
    if (!contentType) {
      throw new BadRequestException('file is not a JPEG, PNG or WebP image')
    }
    const meta = await sharp(buffer).metadata()
    if (!meta.width || !meta.height || meta.width * meta.height > MAX_PIXELS) {
      throw new BadRequestException('image dimensions invalid or too large')
    }

    const jobId = randomUUID()
    const originalKey = `${jobId}.${EXTENSIONS[contentType]}`

    await this.storage.putOriginal(originalKey, buffer, contentType)
    await this.jobs.insert({
      id: jobId,
      ownerId,
      status: 'queued',
      originalKey,
      processedKey: null,
      contentType,
      sizeBytes: buffer.length,
      scenario,
      moderation,
      partition: null,
      offset: null,
      workerId: null,
      error: null,
      processingStartedAt: null,
      finishedAt: null,
    })

    const event: ImageJobEvent = { jobId, ownerId, originalKey, contentType, scenario, moderation }
    try {
      const { partition, offset } = await this.kafka.publishJob(event)
      await this.jobs.update(jobId, { partition, offset: offset ?? null })
    } catch (err) {
      this.logger.error(`publish failed job=${jobId}, compensating`, err as Error)
      await this.jobs.delete(jobId)
      await this.storage.removeOriginal(originalKey)
      throw new InternalServerErrorException('failed to enqueue job')
    }

    return { jobId }
  }

  async getJob(id: string) {
    const job = await this.jobs.findOneBy({ id })
    if (!job) throw new NotFoundException('job not found')
    return this.toView(job)
  }

  async listJobs(ownerId: string) {
    const jobs = await this.jobs.find({ where: { ownerId }, order: { createdAt: 'ASC' } })
    return Promise.all(jobs.map((job) => this.toView(job)))
  }

  async retry(id: string): Promise<{ jobId: string }> {
    const job = await this.jobs.findOneBy({ id })
    if (!job) throw new NotFoundException('job not found')
    if (job.status !== 'failed') {
      throw new BadRequestException('only dead-lettered jobs can be retried')
    }

    await this.jobs.update(id, {
      status: 'queued',
      attempts: 0,
      error: null,
      finishedAt: null,
      workerId: null,
    })

    const event: ImageJobEvent = {
      jobId: job.id,
      ownerId: job.ownerId,
      originalKey: job.originalKey,
      contentType: job.contentType,
      scenario: job.scenario,
      moderation: job.moderation,
    }
    try {
      const { partition, offset } = await this.kafka.publishJob(event)
      await this.jobs.update(id, { partition, offset: offset ?? null })
    } catch (err) {
      this.logger.error(`retry publish failed job=${id}, restoring failed state`, err as Error)
      await this.jobs.update(id, {
        status: 'failed',
        attempts: job.attempts,
        error: job.error,
        finishedAt: job.finishedAt,
        workerId: job.workerId,
      })
      throw new InternalServerErrorException('failed to re-enqueue job')
    }

    return { jobId: job.id }
  }

  async toView(job: Job) {
    const originalUrl = await this.storage.presignedUrl(ORIGINALS_BUCKET, job.originalKey)
    const processedUrl =
      job.status === 'completed' && job.processedKey
        ? await this.storage.presignedUrl(PROCESSED_BUCKET, job.processedKey)
        : null
    return { ...job, originalUrl, processedUrl }
  }
}
