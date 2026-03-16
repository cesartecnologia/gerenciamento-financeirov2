import React from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { signOut } from 'firebase/auth'
import { auth } from '../firebase'

function SidebarIcon({ type }) {
  const props = { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' }

  if (type === 'dashboard') {
    return <svg {...props}><path d="M3 13.2 12 5l9 8.2" /><path d="M5.5 11.5V20h13V11.5" /><path d="M9.5 20v-5h5v5" /></svg>
  }
  if (type === 'lancamentos') {
    return <svg {...props}><path d="M12 5v14" /><path d="M5 12h14" /></svg>
  }
  if (type === 'saidas') {
    return <svg {...props}><path d="M5 12h14" /><path d="M15 7l4 5-4 5" /></svg>
  }
  if (type === 'investimentos') {
    return <svg {...props}><path d="M12 18V6" /><path d="m7 11 5-5 5 5" /><path d="M5 19h14" /></svg>
  }
  if (type === 'relatorios') {
    return <svg {...props}><path d="M5 19V9" /><path d="M12 19V5" /><path d="M19 19v-7" /></svg>
  }
  return <svg {...props}><path d="M9 5H5v14h4" /><path d="M15 17l4-5-4-5" /><path d="M19 12H9" /></svg>
}

const links = [
  { label: 'Dashboard', path: '/', icon: 'dashboard' },
  { label: 'Entrada', path: '/lancamentos', icon: 'lancamentos' },
  { label: 'Saída', path: '/saidas', icon: 'saidas' },
  { label: 'Investimentos', path: '/investimentos', icon: 'investimentos' },
  { label: 'Relatórios', path: '/relatorios', icon: 'relatorios' },
]

export default function Sidebar() {
  const location = useLocation()
  const navigate = useNavigate()

  async function handleSignOut() {
    await signOut(auth)
    navigate('/login', { replace: true })
  }

  return (
    <aside className="glass sidebar-shell">
      <div className="sidebar-header">
        <button type="button" className="sidebar-brand" onClick={() => navigate('/')}>
          Gestão Financeira
        </button>
      </div>

      <nav className="sidebar-nav">
        {links.map((link) => {
          const active = location.pathname === link.path
          return (
            <button
              key={link.path}
              type="button"
              className={`sidebar-link ${active ? 'sidebar-link-active' : ''}`}
              onClick={() => navigate(link.path)}
            >
              <span className="sidebar-link-icon"><SidebarIcon type={link.icon} /></span>
              <span>{link.label}</span>
            </button>
          )
        })}
      </nav>

      <button type="button" className="w-full sidebar-exit sidebar-link sidebar-link-danger" onClick={handleSignOut}>
        <span className="sidebar-link-icon"><SidebarIcon type="sair" /></span>
        <span>Sair</span>
      </button>
    </aside>
  )
}
