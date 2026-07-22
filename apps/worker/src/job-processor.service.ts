import { Injectable, Logger } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { ImageJobEvent, Job, JobStatus, MAX_ATTEMPTS } from '@mqip/contracts'
import { Repository } from 'typeorm'
import { DlqService } from './dlq.service'
import { MessageContext } from './message-context'
import { PipelineService } from './pipeline.service'
import { ProcessTerminator } from './process-terminator.service'
import { RetryDelayService } from './retry-delay.service'
import { ScenarioPolicyService } from './scenario-policy.service'
import { StorageService } from './storage.service'

export interface ProcessingResult {
  attempt: number
  outcome: JobStatus | 'missing' | 'duplicate'
}

@Injectable()
export class JobProcessorService {
  private readonly logger = new Logger(JobProcessorService.name)

  constructor(
    @InjectRepository(Job) private readonly jobs: Repository<Job>,
    private readonly pipeline: PipelineService,
    private readonly storage: StorageService,
    private readonly scenarios: ScenarioPolicyService,
    private readonly retries: RetryDelayService,
    private readonly dlq: DlqService,
    private readonly processTerminator: ProcessTerminator,
  ) {}

  async process(event: ImageJobEvent, context: MessageContext): Promise<ProcessingResult> {
    const job = await this.jobs.findOneBy({ id: event.jobId })
    if (!job) {
      this.log('warn', 'job.missing', event, context, 0, 'missing')
      return { attempt: 0, outcome: 'missing' }
    }
    if (job.status === 'completed' || job.status === 'rejected' || job.status === 'failed') {
      this.log('log', 'job.duplicate', event, context, job.attempts, 'duplicate', {
        persistedStatus: job.status,
      })
      return { attempt: job.attempts, outcome: 'duplicate' }
    }

    for (let attempt = job.attempts + 1; attempt <= MAX_ATTEMPTS; attempt++) {
      await this.jobs.update(job.id, {
        status: 'processing',
        attempts: attempt,
        workerId: context.workerId,
        partition: context.partition,
        offset: context.offset,
        processingStartedAt: job.processingStartedAt ?? new Date(),
      })
      this.log('log', 'job.processing', event, context, attempt, 'processing')

      try {
        this.scenarios.beforeWork(event.scenario)
        const original = await this.storage.getOriginal(event.originalKey)
        const processed = await this.pipeline.process(original)
        const verdict = await this.pipeline.moderate(event.moderation)
        const processedKey = `${event.jobId}.webp`

        if (verdict === 'approved') {
          // The deterministic key makes replay an overwrite, not a duplicate object.
          await this.storage.putProcessed(processedKey, processed)
        }

        if (this.scenarios.shouldCrashAfterWork(event.scenario, attempt)) {
          this.log('warn', 'job.crashed-before-ack', event, context, attempt, 'crashed', {
            verdict,
          })
          this.processTerminator.terminate(1)
          return { attempt, outcome: 'processing' }
        }

        const status = verdict === 'approved' ? 'completed' : 'rejected'
        await this.jobs.update(job.id, {
          status,
          processedKey: verdict === 'approved' ? processedKey : null,
          finishedAt: new Date(),
          error: null,
        })
        this.log('log', 'job.finished', event, context, attempt, status)
        return { attempt, outcome: status }
      } catch (caught) {
        const error = (caught as Error).message
        this.log(
          'error',
          'job.attempt-failed',
          event,
          context,
          attempt,
          attempt < MAX_ATTEMPTS ? 'retrying' : 'exhausted',
          { error },
        )
        if (attempt < MAX_ATTEMPTS) {
          await this.retries.waitAfter(attempt)
          continue
        }

        await this.dlq.publish(event, error, attempt, context)
        await this.jobs.update(job.id, {
          status: 'failed',
          error,
          finishedAt: new Date(),
        })
        return { attempt, outcome: 'failed' }
      }
    }

    throw new Error(`retry loop exhausted unexpectedly for job ${event.jobId}`)
  }

  private log(
    level: 'log' | 'warn' | 'error',
    logEvent: string,
    event: ImageJobEvent,
    context: MessageContext,
    attempt: number,
    outcome: string,
    details: Record<string, unknown> = {},
  ): void {
    this.logger[level]({
      event: logEvent,
      jobId: event.jobId,
      ownerId: event.ownerId,
      topic: context.topic,
      partition: context.partition,
      offset: context.offset,
      workerId: context.workerId,
      attempt,
      outcome,
      ...details,
    })
  }
}
