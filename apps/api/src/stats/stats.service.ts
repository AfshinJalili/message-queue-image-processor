import { Injectable } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import {
  IMAGE_JOBS_PARTITIONS,
  Job,
  JOB_STATUSES,
  JobStatus,
  QueueStats,
  WORKERS_GROUP_ID,
  WorkerStats,
} from '@mqip/contracts'
import { Repository } from 'typeorm'
import { KafkaService } from '../kafka/kafka.service'

@Injectable()
export class StatsService {
  constructor(
    @InjectRepository(Job) private readonly jobs: Repository<Job>,
    private readonly kafka: KafkaService,
  ) {}

  async stats(): Promise<QueueStats> {
    const [jobs, lag] = await Promise.all([this.jobs.find(), this.kafka.consumerLag()])

    const statusCounts = Object.fromEntries(JOB_STATUSES.map((s) => [s, 0])) as Record<
      JobStatus,
      number
    >
    for (const job of jobs) statusCounts[job.status]++

    const partitions = Array.from({ length: IMAGE_JOBS_PARTITIONS }, (_, partition) => ({
      partition,
      jobs: jobs.filter((job) => job.partition === partition).length,
      lag: lag ? (lag[partition] ?? 0) : null,
    }))

    const byWorker = new Map<string, WorkerStats>()
    for (const job of jobs) {
      if (!job.workerId || !job.finishedAt) continue
      const entry = byWorker.get(job.workerId) ?? {
        workerId: job.workerId,
        processed: 0,
        failed: 0,
        lastFinishedAt: null,
      }
      entry.processed++
      if (job.status === 'failed') entry.failed++
      const finishedAt = job.finishedAt.toISOString()
      if (!entry.lastFinishedAt || finishedAt > entry.lastFinishedAt) {
        entry.lastFinishedAt = finishedAt
      }
      byWorker.set(job.workerId, entry)
    }
    const workers = [...byWorker.values()].sort((a, b) => a.workerId.localeCompare(b.workerId))

    const completed = jobs.filter(
      (job) => job.status === 'completed' && job.processingStartedAt && job.finishedAt,
    )
    const avgProcessingMs = completed.length
      ? Math.round(
          completed.reduce(
            (sum, job) => sum + (job.finishedAt!.getTime() - job.processingStartedAt!.getTime()),
            0,
          ) / completed.length,
        )
      : null

    return {
      statusCounts,
      partitions,
      workers,
      dlqSize: statusCounts.failed,
      avgProcessingMs,
      consumerGroup: {
        groupId: WORKERS_GROUP_ID,
        totalLag: lag ? Object.values(lag).reduce((sum, value) => sum + value, 0) : null,
      },
    }
  }
}
