import React, { useEffect, useMemo, useState } from 'react'
import { collection, getDocs, deleteDoc, doc } from 'firebase/firestore'
import { useNavigate } from 'react-router-dom'
import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import { motion } from 'framer-motion'
import LayoutShell from '../components/LayoutShell'
import CompactHeader from '../components/CompactHeader'
import Modal from '../components/Modal'
import { useAuth } from '../context/AuthContext'
import { db } from '../firebase'
import { formatBRL } from '../utils/formatBRL'
import { formatDateBR, sortByDateAsc, toDateObject } from '../utils/date'

const TYPE_OPTIONS = [
  { value: 'all', label: 'Todos os tipos' },
  { value: 'entrada', label: 'Entradas' },
  { value: 'saida', label: 'Saídas' },
  { value: 'investimento', label: 'Aportes em investimento' },
  { value: 'resgate_investimento', label: 'Resgates de investimento' },
]

const QUICK_FILTERS = [
  { key: 'today', label: 'Hoje' },
  { key: '7days', label: '7 dias' },
  { key: '30days', label: '30 dias' },
  { key: 'month', label: 'Este mês' },
]

function formatDateInput(date) {
  return date.toISOString().slice(0, 10)
}

export default function Relatorios() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [items, setItems] = useState([])
  const [categoriesMap, setCategoriesMap] = useState({})
  const [message, setMessage] = useState('')
  const [selectedDelete, setSelectedDelete] = useState(null)

  useEffect(() => {
    if (!user?.uid) return
    loadAll()
  }, [user?.uid])

  async function loadAll() {
    try {
      const [transactionsSnap, categoriesSnap] = await Promise.all([
        getDocs(collection(db, 'users', user.uid, 'transactions')),
        getDocs(collection(db, 'users', user.uid, 'categories')),
      ])

      const data = transactionsSnap.docs.map((d) => ({ id: d.id, ...d.data() }))
      const categories = {}
      categoriesSnap.docs.forEach((d) => {
        categories[d.id] = d.data().name
      })

      setItems(sortByDateAsc(data).reverse())
      setCategoriesMap(categories)
    } catch (error) {
      setMessage(`Erro ao carregar relatórios: ${error.message}`)
    }
  }

  async function deleteItem() {
    if (!selectedDelete) return

    try {
      await deleteDoc(doc(db, 'users', user.uid, 'transactions', selectedDelete.id))
      setItems((prev) => prev.filter((item) => item.id !== selectedDelete.id))
      setSelectedDelete(null)
    } catch (error) {
      setMessage(`Erro ao excluir: ${error.message}`)
    }
  }

  function applyQuickFilter(key) {
    const now = new Date()
    const endDate = formatDateInput(now)

    if (key === 'today') {
      setStart(endDate)
      setEnd(endDate)
      return
    }

    if (key === '7days') {
      const startDate = new Date(now)
      startDate.setDate(startDate.getDate() - 6)
      setStart(formatDateInput(startDate))
      setEnd(endDate)
      return
    }

    if (key === '30days') {
      const startDate = new Date(now)
      startDate.setDate(startDate.getDate() - 29)
      setStart(formatDateInput(startDate))
      setEnd(endDate)
      return
    }

    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1)
    setStart(formatDateInput(firstDay))
    setEnd(endDate)
  }

  const filteredList = useMemo(() => {
    return items.filter((item) => {
      const itemDate = toDateObject(item.date)
      const startDate = toDateObject(start)
      const endDate = toDateObject(end)
      const itemTitle = String(item.title || '').toLowerCase()
      const term = search.trim().toLowerCase()

      if (startDate && itemDate && itemDate < startDate) return false
      if (endDate && itemDate && itemDate > endDate) return false
      if (typeFilter !== 'all' && item.type !== typeFilter) return false
      if (categoryFilter !== 'all' && item.categoryId !== categoryFilter) return false
      if (term && !itemTitle.includes(term)) return false
      return true
    })
  }, [items, start, end, typeFilter, categoryFilter, search])

  const summary = useMemo(() => {
    return filteredList.reduce((acc, item) => {
      const value = Number(item.value || 0)
      acc.count += 1
      if (item.type === 'entrada') acc.entrada += value
      if (item.type === 'saida') acc.saida += value
      if (item.type === 'investimento') acc.investimento += value
      if (item.type === 'resgate_investimento') acc.resgate += value
      return acc
    }, { count: 0, entrada: 0, saida: 0, investimento: 0, resgate: 0 })
  }, [filteredList])

  const saldoOperacional = summary.entrada - summary.saida
  const saldoInvestido = summary.investimento - summary.resgate

  function exportPDF() {
    const docPDF = new jsPDF({ orientation: 'landscape' })
    docPDF.setFontSize(16)
    docPDF.text('Relatório Financeiro', 14, 16)
    docPDF.setFontSize(10)
    docPDF.text(`Gerado em: ${new Date().toLocaleString('pt-BR')}`, 14, 24)
    docPDF.text(`Período: ${start || 'início'} até ${end || 'hoje'}`, 14, 30)
    docPDF.text(`Tipo: ${TYPE_OPTIONS.find((o) => o.value === typeFilter)?.label || 'Todos'} | Busca: ${search || 'sem busca'}`, 14, 36)
    docPDF.text(`Saldo operacional: R$ ${formatBRL(saldoOperacional)}`, 14, 42)
    docPDF.text(`Saldo investido: R$ ${formatBRL(saldoInvestido)}`, 110, 42)

    autoTable(docPDF, {
      head: [['Título', 'Tipo', 'Valor', 'Categoria', 'Data', 'Observações']],
      body: filteredList.map((item) => [
        item.title || '',
        TYPE_OPTIONS.find((o) => o.value === item.type)?.label || item.type || '',
        `R$ ${formatBRL(item.value || 0)}`,
        categoriesMap[item.categoryId] || '-',
        formatDateBR(item.date),
        item.notes || '-',
      ]),
      startY: 48,
      styles: { fontSize: 9 },
      headStyles: { fillColor: [28, 18, 45] },
    })

    docPDF.save('relatorio-financeiro.pdf')
  }

  return (
    <LayoutShell>
      <div className="min-h-[70vh] flex flex-col gap-6">
        <CompactHeader
          eyebrow="Relatórios"
          title="Relatórios financeiros"
          secondaryLabel="Nova entrada"
          onSecondary={() => navigate('/lancamentos')}
          actionLabel="Exportar PDF"
          onAction={exportPDF}
        />

        {message && <div className="status-banner">{message}</div>}

        <div className="glass p-6 relative page-stack">
          <div className="quick-filter-row">
            {QUICK_FILTERS.map((filter) => (
              <button key={filter.key} className="btn-pill quick-filter-button" onClick={() => applyQuickFilter(filter.key)}>
                {filter.label}
              </button>
            ))}
            <button className="btn-pill quick-filter-button" onClick={() => { setStart(''); setEnd(''); setTypeFilter('all'); setCategoryFilter('all'); setSearch('') }}>
              Limpar filtros
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
            <input type="date" value={start} onChange={(e) => setStart(e.target.value)} className="input-glass" />
            <input type="date" value={end} onChange={(e) => setEnd(e.target.value)} className="input-glass" />
            <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="input-glass">
              {TYPE_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
            <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="input-glass">
              <option value="all">Todas as categorias</option>
              {Object.entries(categoriesMap).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            </select>
            <input className="input-glass" placeholder="Buscar por título" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          <motion.div className="glass p-5" initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
            <h3 className="text-sm text-white/65">Total de registros</h3>
            <p className="text-2xl font-semibold mt-2">{summary.count}</p>
          </motion.div>
          <motion.div className="glass p-5" initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
            <h3 className="text-sm text-white/65">Saldo operacional</h3>
            <p className={`text-2xl font-semibold mt-2 ${saldoOperacional >= 0 ? 'text-green-300' : 'text-red-400'}`}>R$ {formatBRL(saldoOperacional)}</p>
          </motion.div>
          <motion.div className="glass p-5" initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
            <h3 className="text-sm text-white/65">Aportes</h3>
            <p className="text-2xl font-semibold mt-2 text-sky-300">R$ {formatBRL(summary.investimento)}</p>
          </motion.div>
          <motion.div className="glass p-5" initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
            <h3 className="text-sm text-white/65">Saldo investido</h3>
            <p className="text-2xl font-semibold mt-2 text-amber-300">R$ {formatBRL(saldoInvestido)}</p>
          </motion.div>
        </div>

        <div className="p-6 glass">
          <div className="section-head-row">
            <h3 className="section-title section-title-sm">Movimentações</h3>
            <div className="text-sm text-white/60">{filteredList.length} resultado(s)</div>
          </div>

          {filteredList.length === 0 ? (
            <p className="text-white/65">Nenhum lançamento encontrado com os filtros atuais.</p>
          ) : (
            <div className="overflow-auto">
              <table className="w-full text-left min-w-[900px] professional-table">
                <thead>
                  <tr className="text-sm text-white/80">
                    <th className="p-2">Título</th>
                    <th className="p-2">Tipo</th>
                    <th className="p-2">Valor</th>
                    <th className="p-2">Categoria</th>
                    <th className="p-2">Data</th>
                    <th className="p-2">Observações</th>
                    <th className="p-2 text-center">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredList.map((item) => (
                    <tr key={item.id} className="border-t border-white/6">
                      <td className="p-2 font-medium">{item.title}</td>
                      <td className="p-2">{TYPE_OPTIONS.find((option) => option.value === item.type)?.label || item.type}</td>
                      <td className="p-2">R$ {formatBRL(item.value)}</td>
                      <td className="p-2">{categoriesMap[item.categoryId] || '-'}</td>
                      <td className="p-2">{formatDateBR(item.date)}</td>
                      <td className="p-2 max-w-[260px] truncate">{item.notes || '-'}</td>
                      <td className="p-2">
                        <div className="flex flex-col sm:flex-row gap-2 justify-center">
                          <button className="btn-pill text-xs px-3 py-1 w-full sm:w-auto" onClick={() => navigate(`/editar/${item.id}`)}>Editar</button>
                          <button className="btn-red-animated text-xs px-3 py-1 w-full sm:w-auto" onClick={() => setSelectedDelete(item)}>Excluir</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <Modal open={Boolean(selectedDelete)} title="Confirmar exclusão" onClose={() => setSelectedDelete(null)}>
          <div className="page-stack">
            <p className="text-white/75 leading-relaxed">
              Você está prestes a excluir <strong>{selectedDelete?.title}</strong>. Essa ação remove apenas esse lançamento e não altera os demais dados do Firebase.
            </p>
            <div className="flex justify-end gap-2">
              <button className="btn-pill" onClick={() => setSelectedDelete(null)}>Cancelar</button>
              <button className="btn-red-animated" onClick={deleteItem}>Excluir agora</button>
            </div>
          </div>
        </Modal>
      </div>
    </LayoutShell>
  )
}
