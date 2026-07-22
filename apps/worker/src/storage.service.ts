import { Injectable, OnModuleInit } from '@nestjs/common'
import { ORIGINALS_BUCKET, PROCESSED_BUCKET } from '@mqip/contracts'
import {
  createObjectStorageClient,
  ensureObjectStorageBuckets,
} from '@mqip/platform'

@Injectable()
export class StorageService implements OnModuleInit {
  private readonly client = createObjectStorageClient()

  async onModuleInit() {
    await ensureObjectStorageBuckets(this.client)
  }

  async getOriginal(key: string): Promise<Buffer> {
    const stream = await this.client.getObject(ORIGINALS_BUCKET, key)
    const chunks: Buffer[] = []
    for await (const chunk of stream) chunks.push(chunk as Buffer)
    return Buffer.concat(chunks)
  }

  async putProcessed(key: string, buffer: Buffer) {
    await this.client.putObject(PROCESSED_BUCKET, key, buffer, buffer.length, {
      'Content-Type': 'image/webp',
    })
  }
}
