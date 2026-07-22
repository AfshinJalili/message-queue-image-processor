import { StatsService } from './stats.service'

function job(overrides: Record<string, unknown>) {
  return {
    id: 'x',
    ownerId: 'o',
    status: 'queued',
    attempts: 0,
    partition: null,
    workerId: null,
    createdAt: new Date('2026-01-01T00:00:00Z'),
    processingStartedAt: null,
    finishedAt: null,
    ...overrides,
  }
}

function makeService(jobRows: unknown[], lag: Record<number, number> | null) {
  const jobs = { find: jest.fn().mockResolvedValue(jobRows) }
  const kafka = { consumerLag: jest.fn().mockResolvedValue(lag) }
  return new StatsService(jobs as any, kafka as any)
}

describe('StatsService.stats', () => {
  it('aggregates status counts, partitions, workers and lag', async () => {
    const rows = [
      job({ id: 'a', status: 'queued', partition: 0 }),
      job({
        id: 'b',
        status: 'completed',
        partition: 0,
        workerId: 'w1',
        processingStartedAt: new Date('2026-01-01T00:00:00Z'),
        finishedAt: new Date('2026-01-01T00:00:02Z'),
      }),
      job({
        id: 'c',
        status: 'failed',
        partition: 3,
        workerId: 'w2',
        processingStartedAt: new Date('2026-01-01T00:00:00Z'),
        finishedAt: new Date('2026-01-01T00:00:01Z'),
      }),
    ]
    const service = makeService(rows, { 0: 2, 1: 0, 2: 0, 3: 1, 4: 0, 5: 0 })

    const stats = await service.stats()

    expect(stats.statusCounts).toEqual({
      queued: 1,
      processing: 0,
      completed: 1,
      failed: 1,
      rejected: 0,
    })
    expect(stats.partitions).toHaveLength(6)
    expect(stats.partitions[0]).toEqual({ partition: 0, jobs: 2, lag: 2 })
    expect(stats.partitions[3]).toEqual({ partition: 3, jobs: 1, lag: 1 })
    expect(stats.workers).toEqual([
      { workerId: 'w1', processed: 1, failed: 0, lastFinishedAt: '2026-01-01T00:00:02.000Z' },
      { workerId: 'w2', processed: 1, failed: 1, lastFinishedAt: '2026-01-01T00:00:01.000Z' },
    ])
    expect(stats.dlqSize).toBe(1)
    expect(stats.avgProcessingMs).toBe(2000)
    expect(stats.consumerGroup).toEqual({ groupId: 'image-workers', totalLag: 3 })
  })

  it('reports null lag when Kafka admin is unavailable', async () => {
    const service = makeService([], null)
    const stats = await service.stats()
    expect(stats.partitions.every((p) => p.lag === null)).toBe(true)
    expect(stats.consumerGroup.totalLag).toBeNull()
    expect(stats.avgProcessingMs).toBeNull()
  })
})
