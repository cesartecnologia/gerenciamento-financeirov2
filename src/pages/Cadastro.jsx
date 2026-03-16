import React, { useEffect, useState } from 'react'
import { collection, addDoc, getDocs, serverTimestamp } from 'firebase/firestore'
import { useLocation, useNavigate } from 'react-router-dom'
import LayoutShell from '../components/LayoutShell'
import CompactHeader from '../components/CompactHeader'
import { useAuth } from '../context/AuthContext'
import { db } from '../firebase'

const PAGE_CONFIG = {
  '/lancamentos': {
    kicker: 'Entradas',
    title: 'Registrar entrada',
    subtitle: '',
    defaultType: 'entrada',
    accentClass: 'accent-entrada',
    primaryButton: 'Salvar entrada',
    options: [{ value: 'entrada', label: 'Entrada' }],
    amountLabel: 'Valor da entrada',
    titlePlaceholder: 'Ex.: venda à vista, recebimento de cliente, entrada no caixa',
  },
  '/saidas': {
    kicker: 'Saídas',
    title: 'Registrar saída',
    subtitle: '',
    defaultType: 'saida',
    accentClass: 'accent-saida',
    primaryButton: 'Salvar saída',
    options: [{ value: 'saida', label: 'Saída' }],
    amountLabel: 'Valor da saída',
    titlePlaceholder: 'Ex.: fornecedor, aluguel, retirada do caixa, conta do dia',
  },
  '/investimentos': {
    kicker: 'Investimentos',
    title: 'Registrar investimento',
    subtitle: '',
    defaultType: 'investimento',
    accentClass: 'accent-investimento',
    primaryButton: 'Salvar movimentação',
    options: [
      { value: 'investimento', label: 'Aporte em investimento' },
      { value: 'resgate_investimento', label: 'Resgate de investimento' },
    ],
    amountLabel: 'Valor da movimentação',
    titlePlaceholder: 'Ex.: aporte na reserva, resgate do CDB, movimentação da aplicação',
  },
}

export default function Cadastro() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const config = PAGE_CONFIG[location.pathname] || PAGE_CONFIG['/lancamentos']

  const [title, setTitle] = useState('')
  const [value, setValue] = useState('')
  const [type, setType] = useState(config.defaultType)
  const [category, setCategory] = useState('')
  const [notes, setNotes] = useState('')
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  const [categories, setCategories] = useState([])
  const [showCatModal, setShowCatModal] = useState(false)
  const [newCatName, setNewCatName] = useState('')
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setType(config.defaultType)
    setMessage('')
  }, [config.defaultType, location.pathname])

  useEffect(() => {
    if (user?.uid) loadCategories()
  }, [user?.uid])

  async function loadCategories() {
    const snap = await getDocs(collection(db, 'users', user.uid, 'categories'))
    const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
    setCategories(list)
  }

  async function handleSave(e) {
    e.preventDefault()
    setMessage('')

    if (!title.trim() || !value || !category) {
      setMessage('Preencha título, valor e categoria.')
      return
    }

    const numericValue = Number(String(value).replace(',', '.'))
    if (Number.isNaN(numericValue) || numericValue <= 0) {
      setMessage('Informe um valor válido maior que zero.')
      return
    }

    setSaving(true)

    try {
      await addDoc(collection(db, 'users', user.uid, 'transactions'), {
        title: title.trim(),
        value: numericValue,
        type,
        categoryId: category,
        notes: notes.trim(),
        date,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })

      navigate('/relatorios')
    } catch (error) {
      setMessage(`Erro ao salvar lançamento: ${error.message}`)
    } finally {
      setSaving(false)
    }
  }

  async function handleAddCat() {
    if (!newCatName.trim()) return

    try {
      const ref = await addDoc(collection(db, 'users', user.uid, 'categories'), {
        name: newCatName.trim(),
        createdAt: serverTimestamp(),
      })

      setCategories((prev) => [...prev, { id: ref.id, name: newCatName.trim() }])
      setCategory(ref.id)
      setNewCatName('')
      setShowCatModal(false)
    } catch (error) {
      setMessage(`Erro ao criar categoria: ${error.message}`)
    }
  }



  return (
    <LayoutShell>
      <div className="page-stack page-stack-lg form-page-shell">
        <CompactHeader
          title={config.title}
        />

        {message && <div className="status-banner">{message}</div>}

        <div className="glass entry-form-card entry-form-card-single">
          <form onSubmit={handleSave} className="page-stack page-stack-md">
            <div className="entry-form-header entry-form-header-clean">
              <div>
                <h2 className="section-title section-title-sm">Dados da movimentação</h2>
              </div>
            </div>

            <div className="entry-form-grid entry-form-grid-clean">
              <div className="field-block field-block-wide">
                <label className="field-label">Descrição</label>
                <input className="input-glass" placeholder={config.titlePlaceholder} value={title} onChange={(e) => setTitle(e.target.value)} />
              </div>

              <div className="field-block">
                <label className="field-label">{config.amountLabel}</label>
                <input className="input-glass" placeholder="0,00" inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} />
              </div>

              <div className="field-block">
                <label className="field-label">Data</label>
                <input type="date" className="input-glass" value={date} onChange={(e) => setDate(e.target.value)} />
              </div>

              <div className="field-block">
                <label className="field-label">Tipo</label>
                <select className="input-glass" value={type} onChange={(e) => setType(e.target.value)} disabled={config.options.length === 1}>
                  {config.options.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </div>

              <div className="field-block field-block-wide">
                <label className="field-label">Categoria</label>
                <div className="flex gap-2 items-center">
                  <select className="input-glass flex-1" value={category} onChange={(e) => setCategory(e.target.value)}>
                    <option value="">Selecione uma categoria</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>

                  <button type="button" className="btn-add-cat" onClick={() => setShowCatModal(true)} title="Nova categoria">
                    +
                  </button>
                </div>
              </div>

              <div className="field-block field-block-full">
                <label className="field-label">Observações</label>
                <textarea className="input-glass min-h-[140px]" placeholder="Opcional" value={notes} onChange={(e) => setNotes(e.target.value)} />
              </div>
            </div>

            <div className="entry-form-footer entry-form-footer-clean">
              <button type="button" className="btn-pill" onClick={() => navigate('/relatorios')}>Cancelar</button>
              <button type="submit" className="btn-red-animated px-6" disabled={saving}>
                {saving ? 'Salvando...' : config.primaryButton}
              </button>
            </div>
          </form>
        </div>

        {showCatModal && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 px-4">
            <div className="glass p-6 rounded-xl w-full max-w-sm">
              <h2 className="text-lg font-semibold mb-3">Nova Categoria</h2>
              <input className="input-glass w-full mb-3" placeholder="Nome da categoria" value={newCatName} onChange={(e) => setNewCatName(e.target.value)} />
              <div className="flex justify-end gap-2">
                <button className="btn-pill" type="button" onClick={() => setShowCatModal(false)}>Cancelar</button>
                <button className="btn-red-animated" type="button" onClick={handleAddCat}>Salvar</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </LayoutShell>
  )
}
