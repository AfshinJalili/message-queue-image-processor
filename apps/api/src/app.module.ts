import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { createDatabaseOptions } from '@mqip/platform'
import { ImagesModule } from './images/images.module'
import { StatsModule } from './stats/stats.module'
import { Init1750000000000 } from './migrations/1750000000000-init'
import { UpdatedAt1753100000000 } from './migrations/1753100000000-updated-at'

@Module({
  imports: [
    TypeOrmModule.forRoot(
      createDatabaseOptions({
      migrations: [Init1750000000000, UpdatedAt1753100000000],
      migrationsRun: true,
      }),
    ),
    ImagesModule,
    StatsModule,
  ],
})
export class AppModule {}
