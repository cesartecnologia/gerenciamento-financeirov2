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

export default function Dashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [transactions] = useTransactions(user?.uid)
  const [categoriesMap, setCategoriesMap] = useState({})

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

  const lastTransactions = useMemo(() => {
    return sortByDateAsc([...transactions]).reverse().slice(0, 6)
  }, [transactions])

  return (
    <LayoutShell>
      <div className="page-stack page-stack-lg">
        <CompactHeader
          eyebrow="Dashboard"
          title="Visão geral do caixa e dos investimentos"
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
            <p className="text-2xl font-semibold text-green-400">R$ {formatBRL(totals.entrada)}</p>
          </div>

          <div className="glass summary-card">
            <h3 className="text-sm text-white/70">Saídas</h3>
            <p className="text-2xl font-semibold text-red-400">R$ {formatBRL(totals.saida)}</p>
          </div>

          <div className="glass summary-card">
            <h3 className="text-sm text-white/70">Aportes em investimentos</h3>
            <p className="text-2xl font-semibold text-sky-300">R$ {formatBRL(totals.investimento)}</p>
          </div>

          <div className="glass summary-card">
            <h3 className="text-sm text-white/70">Resgates de investimentos</h3>
            <p className="text-2xl font-semibold text-amber-300">R$ {formatBRL(totals.resgate_investimento)}</p>
          </div>
        </motion.div>

        <div className="balance-grid">
          <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="glass balance-card">
            <h3 className="text-lg text-white/70 mb-1">Saldo operacional</h3>
            <p className={`text-3xl font-bold ${saldoOperacional >= 0 ? 'text-green-300' : 'text-red-400'}`}>R$ {formatBRL(saldoOperacional)}</p>
            <p className="text-sm text-white/60 mt-2">Considera apenas entradas e saídas do caixa.</p>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }} className="glass balance-card">
            <h3 className="text-lg text-white/70 mb-1">Saldo investido</h3>
            <p className={`text-3xl font-bold ${saldoInvestido >= 0 ? 'text-sky-300' : 'text-amber-300'}`}>R$ {formatBRL(saldoInvestido)}</p>
            <p className="text-sm text-white/60 mt-2">Aportes menos resgates realizados.</p>
          </motion.div>
        </div>

        <div className="dashboard-panels-grid">
          <div className="chart-wrap">
            <ChartPro />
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
                      <strong>R$ {formatBRL(item.value)}</strong>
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
