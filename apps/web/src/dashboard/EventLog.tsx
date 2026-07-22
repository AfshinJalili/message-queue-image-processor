import { AnimatePresence, motion } from 'framer-motion'
import { LogEntry, LogTone } from './useJobStream'

const toneStyles: Record<LogTone, string> = {
  produce: 'text-indigo-300',
  consume: 'text-cyan-300',
  ack: 'text-emerald-300',
  fail: 'text-amber-300',
  dlq: 'text-rose-300',
  system: 'text-slate-400',
}

export function EventLog({ logs, connected }: { logs: LogEntry[]; connected: boolean }) {
  return (
    <div className="flex h-full flex-col rounded-xl border border-border bg-bg">
      <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
        <span className="text-xs font-semibold text-slate-300">Cluster event log</span>
        <span className="flex items-center gap-1.5 font-mono text-[10px] text-slate-600">
          <span
            className={`h-1.5 w-1.5 rounded-full ${connected ? 'bg-emerald-400' : 'bg-rose-400'}`}
          />
          {connected ? 'SSE live · newest first' : 'reconnecting…'}
        </span>
      </div>
      <div className="flex-1 overflow-y-auto p-2">
        {logs.length === 0 ? (
          <div className="flex h-full items-center justify-center text-xs text-slate-600">
            No events yet — send an image to start.
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {logs.map((entry) => (
              <motion.div
                key={entry.id}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex items-start gap-2 rounded px-2 py-1 font-mono text-[11px] leading-relaxed"
              >
                <span className="shrink-0 text-slate-600">{entry.time}</span>
                <span className={toneStyles[entry.tone]}>{entry.text}</span>
                {entry.mine && (
                  <span className="ml-auto shrink-0 rounded bg-indigo-500/15 px-1 text-[9px] font-semibold uppercase text-indigo-300">
                    you
                  </span>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
        )}
      </div>
    </div>
  )
}
