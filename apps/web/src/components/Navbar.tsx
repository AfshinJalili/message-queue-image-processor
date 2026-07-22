import { useState } from 'react'
import { motion } from 'framer-motion'
import { LayersIcon, MenuIcon, XIcon } from 'lucide-react'

const links = [
  { label: 'Concepts', href: '#concepts' },
  { label: 'Patterns', href: '#patterns' },
  { label: 'Live Dashboard', href: '#dashboard' },
  { label: 'Use Cases', href: '#use-cases' },
  { label: 'Brokers', href: '#brokers' },
]

export function Navbar() {
  const [open, setOpen] = useState(false)

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-border/70 bg-bg/80 backdrop-blur-xl">
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8">
        <a href="#top" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-500/15 ring-1 ring-indigo-500/30">
            <LayersIcon className="h-5 w-5 text-indigo-400" />
          </span>
          <span className="text-[15px] font-semibold tracking-tight text-white">QueueLab</span>
        </a>

        <div className="hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="rounded-md px-3 py-2 text-sm font-medium text-slate-400 transition-colors hover:text-white"
            >
              {l.label}
            </a>
          ))}
        </div>

        <div className="hidden md:block">
          <a
            href="#dashboard"
            className="rounded-lg bg-indigo-500 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition-colors hover:bg-indigo-600"
          >
            Open the dashboard
          </a>
        </div>

        <button
          onClick={() => setOpen((v) => !v)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-300 hover:bg-surface md:hidden"
          aria-label="Toggle menu"
        >
          {open ? <XIcon className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
        </button>
      </nav>

      {open && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className="border-t border-border/70 bg-bg px-5 py-3 md:hidden"
        >
          {links.map((l) => (
            <a
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className="block rounded-md px-3 py-2.5 text-sm font-medium text-slate-300 hover:bg-surface"
            >
              {l.label}
            </a>
          ))}
        </motion.div>
      )}
    </header>
  )
}
