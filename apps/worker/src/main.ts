import 'reflect-metadata'
import { NestFactory } from '@nestjs/core'
import { WorkerModule } from './worker.module'
import { ConsumerService } from './consumer.service'

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(WorkerModule)
  await app.get(ConsumerService).start()
}

bootstrap()
