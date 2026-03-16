import React from 'react'
import { useLocation } from 'react-router-dom'
import Sidebar from './Sidebar'

export default function LayoutShell({ children }) {
  const location = useLocation()
  if (location.pathname === '/login') return children

  return (
    <div className="dashboard-layout">
      <Sidebar />
      <section className="page-content-shell">{children}</section>
    </div>
  )
}
