import type { JobStatus } from './domain'

export interface PartitionStats {
  partition: number
  jobs: number
  lag: number | null
}

export interface WorkerStats {
  workerId: string
  processed: number
  failed: number
  lastFinishedAt: string | null
}

export interface QueueStats {
  statusCounts: Record<JobStatus, number>
  partitions: PartitionStats[]
  workers: WorkerStats[]
  dlqSize: number
  avgProcessingMs: number | null
  consumerGroup: {
    groupId: string
    totalLag: number | null
  }
}
