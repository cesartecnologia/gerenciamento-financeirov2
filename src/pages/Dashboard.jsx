import React, { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { collection, getDocs } from 'firebase/firestore'
import { useNavigate } from 'react-router-dom'
import ChartPro from '../components/ChartPro'
import LayoutShell from '../components/LayoutShell'
import CompactHeader from '../components/CompactHeader'
import { useAuth } from '../context/AuthContext'
import { useTransactions } from '../hooks/useFinanceDB'
import { db } from '../firebase'
import { formatBRL } from '../utils/formatBRL'
import { formatDateBR, sortByDateAsc } from '../utils/date'

const TYPE_LABELS = {
  entrada: 'Entrada',
  saida: 'Saída',
  investimento: 'Investimento',
  resgate_investimento: 'Resgate',
}

function typeBadgeClass(type) {
  if (type === 'entrada') return 'type-badge type-badge-entrada'
  if (type === 'saida') return 'type-badge type-badge-saida'
  if (type === 'investimento') return 'type-badge type-badge-investimento'
  return 'type-badge type-badge-resgate'
}

function EyeIcon({ hidden }) {
  const props = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' }

  if (hidden) {
    return (
      <svg {...props} aria-hidden="true">
        <path d="M3 3l18 18" />
        <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
        <path d="M9.9 5.1A9.4 9.4 0 0 1 12 5c5.4 0 9 5.2 9 7 0 0.7-.5 1.8-1.4 3" />
        <path d="M6.6 6.7C4.3 8.2 3 10.8 3 12c0 1.8 3.6 7 9 7 1.5 0 2.9-.4 4.1-1" />
      </svg>
    )
  }

  return (
    <svg {...props} aria-hidden="true">
      <path d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}

export default function Dashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [transactions] = useTransactions(user?.uid)
  const [categoriesMap, setCategoriesMap] = useState({})
  const [privacyMode, setPrivacyMode] = useState(false)

  useEffect(() => {
    if (!user?.uid) return
    async function loadCategories() {
      const snap = await getDocs(collection(db, 'users', user.uid, 'categories'))
      const map = {}
      snap.docs.forEach((docItem) => {
        map[docItem.id] = docItem.data().name
      })
      setCategoriesMap(map)
    }
    loadCategories()
  }, [user?.uid])

  const totals = {
    entrada: 0,
    saida: 0,
    investimento: 0,
    resgate_investimento: 0,
  }

  transactions.forEach((t) => {
    const v = Number(t.value) || 0
    if (t.type === 'entrada') totals.entrada += v
    if (t.type === 'saida') totals.saida += v
    if (t.type === 'investimento') totals.investimento += v
    if (t.type === 'resgate_investimento') totals.resgate_investimento += v
  })

  const saldoOperacional = totals.entrada - totals.saida
  const saldoInvestido = totals.investimento - totals.resgate_investimento
  const displayValue = (value) => privacyMode ? '**********' : `R$ ${formatBRL(value)}`

  const lastTransactions = useMemo(() => {
    return sortByDateAsc([...transactions]).reverse().slice(0, 6)
  }, [transactions])

  return (
    <LayoutShell>
      <div className="page-stack page-stack-lg">
        <CompactHeader
          eyebrow="Dashboard"
          title="Visão geral do caixa e dos investimentos"
          secondaryIcon={<EyeIcon hidden={privacyMode} />}
          secondaryAriaLabel={privacyMode ? 'Mostrar valores do dashboard' : 'Ocultar valores do dashboard'}
          secondaryTitle={privacyMode ? 'Mostrar valores' : 'Ocultar valores'}
          secondaryActive={privacyMode}
          onSecondary={() => setPrivacyMode((current) => !current)}
          actionLabel="Nova entrada"
          onAction={() => navigate('/lancamentos')}
        />

        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="stats-grid"
        >
          <div className="glass summary-card">
            <h3 className="text-sm text-white/70">Entradas</h3>
            <p className="text-2xl font-semibold text-green-400">{displayValue(totals.entrada)}</p>
          </div>

          <div className="glass summary-card">
            <h3 className="text-sm text-white/70">Saídas</h3>
            <p className="text-2xl font-semibold text-red-400">{displayValue(totals.saida)}</p>
          </div>

          <div className="glass summary-card">
            <h3 className="text-sm text-white/70">Aportes em investimentos</h3>
            <p className="text-2xl font-semibold text-sky-300">{displayValue(totals.investimento)}</p>
          </div>

          <div className="glass summary-card">
            <h3 className="text-sm text-white/70">Resgates de investimentos</h3>
            <p className="text-2xl font-semibold text-amber-300">{displayValue(totals.resgate_investimento)}</p>
          </div>
        </motion.div>

        <div className="balance-grid">
          <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="glass balance-card">
            <h3 className="text-lg text-white/70 mb-1">Saldo operacional</h3>
            <p className={`text-3xl font-bold ${saldoOperacional >= 0 ? 'text-green-300' : 'text-red-400'}`}>{displayValue(saldoOperacional)}</p>
            <p className="text-sm text-white/60 mt-2">Considera apenas entradas e saídas do caixa.</p>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }} className="glass balance-card">
            <h3 className="text-lg text-white/70 mb-1">Saldo investido</h3>
            <p className={`text-3xl font-bold ${saldoInvestido >= 0 ? 'text-sky-300' : 'text-amber-300'}`}>{displayValue(saldoInvestido)}</p>
            <p className="text-sm text-white/60 mt-2">Aportes menos resgates realizados.</p>
          </motion.div>
        </div>

        <div className="dashboard-panels-grid">
          <div className="chart-wrap">
            <ChartPro privacyMode={privacyMode} />
          </div>

          <div className="glass latest-card">
            <div className="latest-card-header">
              <div>
                <p className="eyebrow-text">Extrato rápido</p>
                <h3 className="section-title section-title-sm">Últimas movimentações</h3>
              </div>
              <button className="btn-pill" onClick={() => navigate('/relatorios')}>Ver tudo</button>
            </div>

            {lastTransactions.length === 0 ? (
              <div className="empty-state">Nenhum lançamento cadastrado ainda.</div>
            ) : (
              <div className="latest-list">
                {lastTransactions.map((item) => (
                  <button key={item.id} type="button" className="latest-item" onClick={() => navigate(`/editar/${item.id}`)}>
                    <div className="latest-item-main">
                      <div className="latest-item-title">{item.title || 'Sem título'}</div>
                      <div className="latest-item-meta">{categoriesMap[item.categoryId] || 'Sem categoria'} • {formatDateBR(item.date)}</div>
                    </div>
                    <div className="latest-item-side">
                      <span className={typeBadgeClass(item.type)}>{TYPE_LABELS[item.type] || item.type}</span>
                      <strong>{displayValue(item.value)}</strong>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </LayoutShell>
  )
}
