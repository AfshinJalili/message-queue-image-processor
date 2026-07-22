import { Navbar } from './components/Navbar'
import { Hero } from './components/Hero'
import { Concepts } from './components/Concepts'
import { Patterns } from './components/Patterns'
import { Dashboard } from './dashboard/Dashboard'
import { UseCases } from './components/UseCases'
import { Brokers } from './components/Brokers'
import { Footer } from './components/Footer'

export default function App() {
  return (
    <div className="min-h-full w-full bg-bg text-slate-200">
      <Navbar />
      <main>
        <Hero />
        <Concepts />
        <Patterns />
        <Dashboard />
        <UseCases />
        <Brokers />
      </main>
      <Footer />
    </div>
  )
}
