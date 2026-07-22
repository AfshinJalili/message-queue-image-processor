import { motion } from 'framer-motion'

type PatternKey = 'pubsub' | 'workqueue' | 'dlq'

const patterns: { key: PatternKey; title: string; tagline: string; desc: string }[] = [
  {
    key: 'workqueue',
    title: 'Work queue (competing consumers)',
    tagline: 'Scale throughput',
    desc: 'Each message goes to exactly one of many workers. Add consumers and the load spreads automatically — perfect for background jobs.',
  },
  {
    key: 'pubsub',
    title: 'Publish / Subscribe (fan-out)',
    tagline: 'Broadcast events',
    desc: 'One message is copied to every subscriber. An "order placed" event can trigger email, analytics, and inventory independently.',
  },
  {
    key: 'dlq',
    title: 'Dead-letter queue',
    tagline: 'Handle failure',
    desc: 'When a message fails too many times it moves to a dead-letter queue for inspection, instead of blocking the whole pipeline.',
  },
]

function Node({
  label,
  tone = 'slate',
}: {
  label: string
  tone?: 'slate' | 'indigo' | 'cyan' | 'emerald' | 'rose'
}) {
  const tones: Record<string, string> = {
    slate: 'border-slate-600 text-slate-300',
    indigo: 'border-indigo-500/60 text-indigo-300 bg-indigo-500/10',
    cyan: 'border-cyan-500/60 text-cyan-300 bg-cyan-500/10',
    emerald: 'border-emerald-500/60 text-emerald-300 bg-emerald-500/10',
    rose: 'border-rose-500/60 text-rose-300 bg-rose-500/10',
  }
  return (
    <div className={`rounded-lg border px-3 py-2 text-center font-mono text-[11px] ${tones[tone]}`}>
      {label}
    </div>
  )
}

function Dot() {
  return <span className="h-1 w-1 rounded-full bg-slate-600" />
}

function Connector() {
  return (
    <div className="flex flex-1 items-center gap-1">
      <Dot />
      <div className="h-px flex-1 bg-slate-700" />
      <Dot />
    </div>
  )
}

function Diagram({ pattern }: { pattern: PatternKey }) {
  if (pattern === 'workqueue') {
    return (
      <div className="flex items-center gap-3">
        <Node label="producer" tone="indigo" />
        <Connector />
        <Node label="queue" tone="cyan" />
        <Connector />
        <div className="flex flex-col gap-2">
          <Node label="worker A" tone="emerald" />
          <Node label="worker B" tone="emerald" />
          <Node label="worker C" tone="emerald" />
        </div>
      </div>
    )
  }
  if (pattern === 'pubsub') {
    return (
      <div className="flex items-center gap-3">
        <Node label="publisher" tone="indigo" />
        <Connector />
        <Node label="topic" tone="cyan" />
        <Connector />
        <div className="flex flex-col gap-2">
          <Node label="email svc" tone="emerald" />
          <Node label="analytics" tone="emerald" />
          <Node label="inventory" tone="emerald" />
        </div>
      </div>
    )
  }
  return (
    <div className="flex items-center gap-3">
      <Node label="producer" tone="indigo" />
      <Connector />
      <div className="flex flex-col gap-2">
        <Node label="main queue" tone="cyan" />
        <Node label="dead-letter" tone="rose" />
      </div>
      <Connector />
      <Node label="consumer" tone="emerald" />
    </div>
  )
}

export function Patterns() {
  return (
    <section id="patterns" className="border-y border-border/70 bg-surface/40 py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-widest text-cyan-400">
            Messaging patterns
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            The same queue, three ways to route
          </h2>
          <p className="mt-4 text-lg text-slate-400">
            How messages travel from producers to consumers defines the pattern. These three cover
            the vast majority of real-world systems.
          </p>
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-3">
          {patterns.map((p, i) => (
            <motion.div
              key={p.key}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ delay: i * 0.08 }}
              className="flex flex-col rounded-2xl border border-border bg-bg p-6"
            >
              <span className="w-fit rounded-full bg-slate-800 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-slate-300">
                {p.tagline}
              </span>
              <h3 className="mt-4 text-lg font-semibold text-white">{p.title}</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-400">{p.desc}</p>
              <div className="mt-6 rounded-xl border border-border bg-surface/60 p-4">
                <Diagram pattern={p.key} />
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
