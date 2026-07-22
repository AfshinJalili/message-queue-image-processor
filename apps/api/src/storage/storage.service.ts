import { Injectable, OnModuleInit } from '@nestjs/common'
import { ORIGINALS_BUCKET } from '@mqip/contracts'
import {
  createObjectStorageClient,
  ensureObjectStorageBuckets,
} from '@mqip/platform'

@Injectable()
export class StorageService implements OnModuleInit {
  private readonly client = createObjectStorageClient()

  // Presigned URLs are opened by the browser, so they must be signed against
  // the host-reachable endpoint, not the docker-internal one.
  private readonly presignClient = createObjectStorageClient(true)

  async onModuleInit() {
    await ensureObjectStorageBuckets(this.client)
  }

  async putOriginal(key: string, buffer: Buffer, contentType: string) {
    await this.client.putObject(ORIGINALS_BUCKET, key, buffer, buffer.length, {
      'Content-Type': contentType,
    })
  }

  async removeOriginal(key: string) {
    await this.client.removeObject(ORIGINALS_BUCKET, key)
  }

  presignedUrl(bucket: string, key: string): Promise<string> {
    return this.presignClient.presignedGetObject(bucket, key, 600)
  }
}
