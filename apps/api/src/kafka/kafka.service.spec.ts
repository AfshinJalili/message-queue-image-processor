import { IMAGE_JOBS_TOPIC, ImageJobEvent } from '@mqip/contracts'
import { KafkaService } from './kafka.service'

describe('KafkaService.publishJob', () => {
  it('uses ownerId as the Kafka partition key', async () => {
    const producer = {
      send: jest.fn().mockResolvedValue([{ partition: 4, baseOffset: '19' }]),
    }
    const service = new KafkaService()
    ;(service as any).producer = producer
    const event: ImageJobEvent = {
      jobId: 'job-1',
      ownerId: 'owner-42',
      originalKey: 'job-1.png',
      contentType: 'image/png',
      scenario: 'normal',
      moderation: 'approve',
    }

    await expect(service.publishJob(event)).resolves.toEqual({ partition: 4, offset: '19' })
    expect(producer.send).toHaveBeenCalledWith({
      topic: IMAGE_JOBS_TOPIC,
      messages: [{ key: 'owner-42', value: JSON.stringify(event) }],
    })
  })
})

describe('KafkaService.consumerLag', () => {
  function withAdmin(admin: Record<string, jest.Mock>) {
    const service = new KafkaService()
    ;(service as any).kafka = { admin: () => admin }
    return service
  }

  it('computes per-partition lag from topic and group offsets', async () => {
    const admin = {
      connect: jest.fn().mockResolvedValue(undefined),
      disconnect: jest.fn().mockResolvedValue(undefined),
      fetchTopicOffsets: jest.fn().mockResolvedValue([
        { partition: 0, offset: '10', low: '0' },
        { partition: 1, offset: '5', low: '2' },
      ]),
      fetchOffsets: jest.fn().mockResolvedValue([
        {
          topic: IMAGE_JOBS_TOPIC,
          partitions: [
            { partition: 0, offset: '7' },
            { partition: 1, offset: '-1' },
          ],
        },
      ]),
    }
    const service = withAdmin(admin)
    await expect(service.consumerLag()).resolves.toEqual({ 0: 3, 1: 3 })
    expect(admin.disconnect).toHaveBeenCalled()
  })

  it('returns null when the admin client fails', async () => {
    const admin = {
      connect: jest.fn().mockRejectedValue(new Error('broker down')),
      disconnect: jest.fn().mockResolvedValue(undefined),
      fetchTopicOffsets: jest.fn(),
      fetchOffsets: jest.fn(),
    }
    const service = withAdmin(admin)
    await expect(service.consumerLag()).resolves.toBeNull()
  })
})
