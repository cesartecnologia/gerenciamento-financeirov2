import React, { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { db } from '../firebase'
import { collection, getDocs } from 'firebase/firestore'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { motion } from 'framer-motion'
import { formatDateBR, toInputDate } from '../utils/date'

export default function ChartPro({ privacyMode = false }) {
  const { user } = useAuth()
  const [data, setData] = useState([])

  useEffect(() => {
    if (!user?.uid) return
    loadData()
  }, [user?.uid])

  async function loadData() {
    const snap = await getDocs(collection(db, 'users', user.uid, 'transactions'))
    const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
    const map = {}

    list.forEach((item) => {
      const key = toInputDate(item.date)
      if (!key) return

      if (!map[key]) {
        map[key] = {
          key,
          name: formatDateBR(key),
          entrada: 0,
          saida: 0,
          investimento: 0,
          resgate: 0,
        }
      }

      const value = Number(item.value || 0)
      if (item.type === 'entrada') map[key].entrada += value
      if (item.type === 'saida') map[key].saida += value
      if (item.type === 'investimento') map[key].investimento += value
      if (item.type === 'resgate_investimento') map[key].resgate += value
    })

    setData(Object.values(map).sort((a, b) => a.key.localeCompare(b.key)))
  }

  const hasData = useMemo(() => data.some((i) => i.entrada || i.saida || i.investimento || i.resgate), [data])

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="glass p-6 rounded-xl shadow-lg"
    >
      <h2 className="text-xl mb-2 font-semibold">Movimentação por data</h2>
      <div style={{ width: '100%', height: 320 }}>
        <ResponsiveContainer>
          <LineChart data={data}>
            <defs>
              <linearGradient id="gradEntrada" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#00ff95" stopOpacity={1} />
                <stop offset="100%" stopColor="#00c274" stopOpacity={1} />
              </linearGradient>
              <linearGradient id="gradSaida" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#ff3b3b" stopOpacity={1} />
                <stop offset="100%" stopColor="#ff6565" stopOpacity={1} />
              </linearGradient>
              <linearGradient id="gradInv" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#3b82f6" stopOpacity={1} />
                <stop offset="100%" stopColor="#06b6d4" stopOpacity={1} />
              </linearGradient>
              <linearGradient id="gradResgate" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#f59e0b" stopOpacity={1} />
                <stop offset="100%" stopColor="#f97316" stopOpacity={1} />
              </linearGradient>
            </defs>

            <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.28)" />
            <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false} minTickGap={18} />
            <YAxis tick={{ fill: '#64748b' }} axisLine={false} tickLine={false} tickFormatter={(value) => privacyMode ? '***' : value} />
            <Tooltip
              contentStyle={{
                background: 'rgba(255,255,255,0.96)',
                border: '1px solid rgba(148,163,184,0.22)',
                borderRadius: '12px',
                color: '#0f172a',
                boxShadow: '0 12px 28px rgba(15,23,42,0.12)',
              }}
              formatter={(value) => privacyMode ? '**********' : `R$ ${Number(value || 0).toFixed(2)}`}
            />
            <Line type="monotone" dataKey="entrada" name="Entradas" stroke="url(#gradEntrada)" strokeWidth={3} dot={{ r: 4, fill: '#00ff95' }} activeDot={{ r: 7 }} />
            <Line type="monotone" dataKey="saida" name="Saídas" stroke="url(#gradSaida)" strokeWidth={3} dot={{ r: 4, fill: '#ff3b3b' }} activeDot={{ r: 7 }} />
            <Line type="monotone" dataKey="investimento" name="Investimentos" stroke="url(#gradInv)" strokeWidth={3} dot={{ r: 4, fill: '#3b82f6' }} activeDot={{ r: 7 }} />
            <Line type="monotone" dataKey="resgate" name="Resgates" stroke="url(#gradResgate)" strokeWidth={3} dot={{ r: 4, fill: '#f59e0b' }} activeDot={{ r: 7 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {!hasData && <p className="text-sm mt-4" style={{ color: '#64748b' }}>Ainda não há dados suficientes para o gráfico.</p>}
    </motion.div>
  )
}
