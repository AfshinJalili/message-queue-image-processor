import { DLQ_TOPIC, IMAGE_JOBS_PARTITIONS, IMAGE_JOBS_TOPIC } from '@mqip/contracts'
import { Kafka } from 'kafkajs'

export function createKafkaClient(clientId: string): Kafka {
  return new Kafka({
    clientId,
    brokers: (process.env.KAFKA_BROKERS ?? 'localhost:9092').split(','),
    retry: { retries: 10 },
  })
}

export async function ensureKafkaTopics(kafka: Kafka): Promise<void> {
  const admin = kafka.admin()
  await admin.connect()
  try {
    await admin.createTopics({
      topics: [
        { topic: IMAGE_JOBS_TOPIC, numPartitions: IMAGE_JOBS_PARTITIONS },
        { topic: DLQ_TOPIC, numPartitions: 1 },
      ],
      waitForLeaders: true,
    })
  } finally {
    await admin.disconnect()
  }
}
