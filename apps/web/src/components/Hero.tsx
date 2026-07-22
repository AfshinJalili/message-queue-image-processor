import { motion } from 'framer-motion'
import { ArrowRightIcon, PlayIcon } from 'lucide-react'

const stats = [
  { value: '6', label: 'Kafka partitions' },
  { value: '3', label: 'Worker replicas' },
  { value: '202', label: 'Instant response' },
]

export function Hero() {
  return (
    <section id="top" className="relative overflow-hidden border-b border-border/70 pt-16">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-32 left-1/2 h-96 w-[46rem] -translate-x-1/2 rounded-full bg-indigo-600/20 blur-[120px]" />
        <div className="absolute right-0 top-40 h-72 w-72 rounded-full bg-cyan-500/10 blur-[100px]" />
      </div>

      <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 py-20 sm:px-8 lg:grid-cols-2 lg:py-28">
        <div>
          <motion.span
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-cyan-400"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
            Real Kafka · real workers · not a simulation
          </motion.span>

          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="mt-5 text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl"
          >
            Understand <span className="text-indigo-400">message queues</span> by breaking a real
            one.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="mt-5 max-w-xl text-lg leading-relaxed text-slate-400"
          >
            Upload real images into a live Kafka pipeline. Crash workers mid-job, force retries,
            fill the dead-letter queue — then watch delivery guarantees hold up in real time on the
            dashboard below.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="mt-8 flex flex-wrap items-center gap-3"
          >
            <a
              href="#dashboard"
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition-colors hover:bg-indigo-600"
            >
              <PlayIcon className="h-4 w-4" />
              Launch the live dashboard
            </a>
            <a
              href="#concepts"
              className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-5 py-3 text-sm font-semibold text-slate-200 transition-colors hover:border-slate-500"
            >
              Learn the basics
              <ArrowRightIcon className="h-4 w-4" />
            </a>
          </motion.div>

          <div className="mt-10 flex gap-8">
            {stats.map((s) => (
              <div key={s.label}>
                <div className="font-mono text-2xl font-bold text-white">{s.value}</div>
                <div className="mt-1 text-xs text-slate-500">{s.label}</div>
              </div>
            ))}
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
          className="relative"
        >
          <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl shadow-black/40">
            <img
              src="/hero.jpg"
              alt="Isometric illustration of messages flowing through a queue into multiple consumers"
              className="h-full w-full object-cover"
            />
          </div>
        </motion.div>
      </div>
    </section>
  )
}
