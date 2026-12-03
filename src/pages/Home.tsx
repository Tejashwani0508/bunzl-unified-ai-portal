import { Activity, ArrowUpRight, BookOpen, Compass, ExternalLink, Globe2, MessageCircle, Network, Sparkles } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { Module, Quota } from '../services/api'

const applicationIcons: Record<string, LucideIcon> = {
  spark: Sparkles,
  asknexa: MessageCircle,
  matchpoint: Network,
  scout: Compass,
  pulse: Activity,
  novaai: BookOpen,
  atlas: Globe2,
}

interface HomeProps {
  modules: Module[]
  quota: Quota
  breakdown: { moduleName: string; totalTokens: number }[]
  onOpen: (module: Module) => void
  onRetry: () => void
  launching: string | null
}

export default function Home({ modules, breakdown, onOpen, onRetry, launching }: HomeProps) {
  return (
    <>
      <section className="welcome home-welcome">
        <span className="eyebrow">YOUR AI WORKSPACE</span>
        <h1>Welcome to Bunzl AI Hub</h1>
        <p>Access your approved AI tools, track your usage, and manage your quota in one place.</p>
      </section>
      <section className="dashboard-section applications-section" aria-labelledby="apps-heading">
        <div className="section-heading"><div><h2 id="apps-heading">You can select your AI Application</h2><p>Applications assigned to you and ready to use.</p></div><span className="app-count"><ArrowUpRight size={15} /> {modules.length} available</span></div>
        {modules.length === 0 ? <div className="empty-panel">No applications are assigned to you. Contact your administrator. <button className="secondary-button" onClick={onRetry}>Retry</button></div> : (
          <div className="apps-grid">
            {modules.map((module) => {
              const Icon = applicationIcons[module.moduleName] ?? Sparkles
              return (
                <article className="app-card" key={module.moduleName}>
                  <div className="app-icon">{module.iconUrl ? <img src={module.iconUrl} alt="" referrerPolicy="no-referrer" /> : <Icon size={22} strokeWidth={1.8} aria-hidden="true" />}</div>
                  <h3>{module.displayName}</h3>
                  <p>{module.description}</p>
                  <span className="app-usage">{breakdown.find((row) => row.moduleName === module.moduleName)?.totalTokens.toLocaleString('en-US') ?? '—'} tokens used</span>
                  <button className="open-button" disabled={launching !== null} onClick={() => onOpen(module)}> {launching === module.moduleName ? 'Opening...' : `Open ${module.displayName}`} <ExternalLink size={15} /></button>
                  <span className="new-tab-note">Opens in a new tab</span>
                </article>
              )
            })}
          </div>
        )}
      </section>
    </>
  )
}
