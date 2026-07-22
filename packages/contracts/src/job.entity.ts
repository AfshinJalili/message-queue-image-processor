import { Column, CreateDateColumn, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm'
import type { FailureScenario, JobStatus, ModerationChoice } from './domain'

export type { JobStatus } from './domain'

@Entity('jobs')
export class Job {
  @PrimaryColumn('uuid')
  id!: string

  @Column()
  ownerId!: string

  @Column({ type: 'varchar', default: 'queued' })
  status!: JobStatus

  @Column({ type: 'int', default: 0 })
  attempts!: number

  @Column()
  originalKey!: string

  @Column({ type: 'varchar', nullable: true })
  processedKey!: string | null

  @Column()
  contentType!: string

  @Column({ type: 'int' })
  sizeBytes!: number

  @Column({ type: 'varchar' })
  scenario!: FailureScenario

  @Column({ type: 'varchar' })
  moderation!: ModerationChoice

  @Column({ type: 'int', nullable: true })
  partition!: number | null

  @Column({ type: 'varchar', nullable: true })
  offset!: string | null

  @Column({ type: 'varchar', nullable: true })
  workerId!: string | null

  @Column({ type: 'text', nullable: true })
  error!: string | null

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt!: Date

  @Column({ type: 'timestamptz', nullable: true })
  processingStartedAt!: Date | null

  @Column({ type: 'timestamptz', nullable: true })
  finishedAt!: Date | null
}
