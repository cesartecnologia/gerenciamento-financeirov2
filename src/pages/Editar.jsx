import React, { useEffect, useState } from 'react'
import { doc, getDoc, getDocs, updateDoc, collection, serverTimestamp } from 'firebase/firestore'
import { useNavigate, useParams } from 'react-router-dom'
import LayoutShell from '../components/LayoutShell'
import CompactHeader from '../components/CompactHeader'
import { useAuth } from '../context/AuthContext'
import { db } from '../firebase'
import { toInputDate } from '../utils/date'

const TYPE_OPTIONS = [
  { value: 'entrada', label: 'Entrada' },
  { value: 'saida', label: 'Saída' },
  { value: 'investimento', label: 'Aporte em investimento' },
  { value: 'resgate_investimento', label: 'Retirada / resgate de investimento' },
]

export default function Editar() {
  const { user } = useAuth()
  const { id } = useParams()
  const navigate = useNavigate()

  const [data, setData] = useState(null)
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (!user?.uid || !id) return
    loadAll()
  }, [user?.uid, id])

  async function loadAll() {
    try {
      setLoading(true)
      const [transactionSnap, categoriesSnap] = await Promise.all([
        getDoc(doc(db, 'users', user.uid, 'transactions', id)),
        getDocs(collection(db, 'users', user.uid, 'categories')),
      ])

      if (!transactionSnap.exists()) {
        setMessage('Item não encontrado.')
        navigate('/relatorios', { replace: true })
        return
      }

      const item = transactionSnap.data()
      setData({ ...item, date: toInputDate(item.date) })
      setCategories(categoriesSnap.docs.map((d) => ({ id: d.id, ...d.data() })))
    } catch (error) {
      setMessage(`Erro ao carregar item: ${error.message}`)
    } finally {
      setLoading(false)
    }
  }

  async function saveEdit() {
    if (!data?.title?.trim() || !data?.categoryId) {
      setMessage('Preencha título e categoria antes de salvar.')
      return
    }

    const numericValue = Number(String(data.value).replace(',', '.'))
    if (Number.isNaN(numericValue) || numericValue <= 0) {
      setMessage('Informe um valor válido maior que zero.')
      return
    }

    try {
      setLoading(true)
      await updateDoc(doc(db, 'users', user.uid, 'transactions', id), {
        title: data.title.trim(),
        value: numericValue,
        type: data.type || 'entrada',
        categoryId: data.categoryId,
        notes: (data.notes || '').trim(),
        date: data.date || new Date().toISOString().slice(0, 10),
        updatedAt: serverTimestamp(),
      })
      navigate('/relatorios')
    } catch (error) {
      setMessage(`Erro ao salvar: ${error.message}`)
    } finally {
      setLoading(false)
    }
  }


  if (loading && !data) {
    return <LayoutShell><div className="min-h-[50vh] flex items-center justify-center text-white">Carregando...</div></LayoutShell>
  }

  if (!data) {
    return <LayoutShell><div className="status-banner">{message || 'Não foi possível carregar o lançamento.'}</div></LayoutShell>
  }

  return (
    <LayoutShell>
      <div className="page-stack page-stack-lg form-page-shell form-page-shell-full">
        <CompactHeader
          title="Editar movimentação"
        />

        {message && <div className="status-banner">{message}</div>}

        <div className="glass entry-form-card entry-form-card-single">
          <div className="entry-form-grid entry-form-grid-clean">
            <div>
              <label className="field-label">Título</label>
              <input className="input-glass" value={data.title || ''} onChange={(e) => setData({ ...data, title: e.target.value })} />
            </div>

            <div>
              <label className="field-label">Valor</label>
              <input className="input-glass" inputMode="decimal" value={data.value || ''} onChange={(e) => setData({ ...data, value: e.target.value })} />
            </div>

            <div>
              <label className="field-label">Tipo</label>
              <select className="input-glass" value={data.type || 'entrada'} onChange={(e) => setData({ ...data, type: e.target.value })}>
                {TYPE_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </div>

            <div>
              <label className="field-label">Categoria</label>
              <select className="input-glass" value={data.categoryId || ''} onChange={(e) => setData({ ...data, categoryId: e.target.value })}>
                <option value="">Selecione uma categoria</option>
                {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
              </select>
            </div>

            <div>
              <label className="field-label">Data</label>
              <input type="date" className="input-glass" value={data.date || ''} onChange={(e) => setData({ ...data, date: e.target.value })} />
            </div>

            <div className="field-block field-block-full">
              <label className="field-label">Observações</label>
              <textarea className="input-glass min-h-[140px]" value={data.notes || ''} onChange={(e) => setData({ ...data, notes: e.target.value })} />
            </div>
          </div>

          <div className="entry-form-footer entry-form-footer-clean mt-5">
            <button className="btn-pill" onClick={() => navigate('/relatorios')}>Cancelar</button>
            <button className="btn-red-animated" onClick={saveEdit} disabled={loading}>{loading ? 'Salvando...' : 'Salvar Alterações'}</button>
          </div>
        </div>
      </div>
    </LayoutShell>
  )
}
