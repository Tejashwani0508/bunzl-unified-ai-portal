import type { Module } from '../services/api'

export const demoModules: Module[] = [
  { moduleName: 'spark', displayName: 'Spark', description: 'Specification, planning and requirement knowledge.', isEnabled: true, features: ['request'] },
  { moduleName: 'asknexa', displayName: 'AskNexa', description: 'Enterprise knowledge search and insights.', isEnabled: true, features: ['request'] },
  { moduleName: 'matchpoint', displayName: 'MatchPoint', description: 'AI-powered matching and recommendations.', isEnabled: true, features: ['request'] },
  { moduleName: 'scout', displayName: 'Scout', description: 'Intelligent product and information search.', isEnabled: true, features: ['request'] },
  { moduleName: 'pulse', displayName: 'Pulse', description: import.meta.env.VITE_PULSE_DESCRIPTION || 'Application description to be configured', isEnabled: true, features: [], integrationUrl: import.meta.env.VITE_PULSE_URL || '' },
  { moduleName: 'novaai', displayName: 'Nova AI', description: import.meta.env.VITE_NOVA_AI_DESCRIPTION || 'Application description to be configured', isEnabled: true, features: [], integrationUrl: import.meta.env.VITE_NOVA_AI_URL || '' },
  { moduleName: 'atlas', displayName: 'Atlas', description: import.meta.env.VITE_ATLAS_DESCRIPTION || 'Application description to be configured', isEnabled: true, features: [], integrationUrl: import.meta.env.VITE_ATLAS_URL || '' },
]
