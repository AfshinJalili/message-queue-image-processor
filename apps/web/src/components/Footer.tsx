import { LayersIcon } from 'lucide-react'

export function Footer() {
  return (
    <footer className="border-t border-border/70 bg-bg">
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-4 px-5 py-10 sm:flex-row sm:justify-between sm:px-8">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/15 ring-1 ring-indigo-500/30">
            <LayersIcon className="h-4 w-4 text-indigo-400" />
          </span>
          <span className="text-sm font-semibold text-white">QueueLab</span>
        </div>
        <p className="text-xs text-slate-500">
          An interactive message-queue explainer · backed by real Kafka, Postgres and MinIO
        </p>
      </div>
    </footer>
  )
}
