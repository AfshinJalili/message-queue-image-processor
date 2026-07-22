import { firstValueFrom } from 'rxjs'
import { take, toArray } from 'rxjs/operators'
import { MoreThan } from 'typeorm'
import { JobEventsService } from './job-events.service'

function makeService() {
  const jobs = { find: jest.fn().mockResolvedValue([]) }
  const images = {
    toView: jest.fn((job: { id: string }) =>
      Promise.resolve({ ...job, originalUrl: 'http://signed', processedUrl: null }),
    ),
  }
  const service = new JobEventsService(jobs as any, images as any)
  return { service, jobs, images }
}

function changedJob(id: string, updatedAt: Date) {
  return { id, ownerId: 'owner-uuid', status: 'processing', updatedAt }
}

describe('JobEventsService.poll', () => {
  it('emits changed jobs as views to stream subscribers', async () => {
    const { service, jobs } = makeService()
    const updatedAt = new Date()
    jobs.find.mockResolvedValue([changedJob('job-1', updatedAt)])

    const events = firstValueFrom(service.stream().pipe(take(1), toArray()))
    await service.poll()

    const [event] = await events
    expect(event.data).toMatchObject({ id: 'job-1', originalUrl: 'http://signed' })
  })

  it('advances the cursor past the last update so sub-millisecond timestamps are not refetched', async () => {
    const { service, jobs } = makeService()
    const first = new Date('2026-01-01T00:00:00.100Z')
    const second = new Date('2026-01-01T00:00:00.200Z')
    jobs.find.mockResolvedValue([changedJob('job-1', first), changedJob('job-2', second)])

    await service.poll()
    await service.poll()

    const lastCall = jobs.find.mock.calls.at(-1)![0]
    expect(lastCall.where).toEqual({
      updatedAt: MoreThan(new Date(second.getTime() + 1)),
    })
    expect(lastCall.order).toEqual({ updatedAt: 'ASC' })
  })
})
