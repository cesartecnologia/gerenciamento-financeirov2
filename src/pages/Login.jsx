import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { auth, googleProvider } from '../firebase'
import { signInWithPopup, signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth'

export default function Login() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [pass, setPass] = useState('')
  const [isRegister, setIsRegister] = useState(false)
  const [message, setMessage] = useState('')

  async function handleGoogle() {
    try {
      setMessage('')
      await signInWithPopup(auth, googleProvider)
      navigate('/', { replace: true })
    } catch (err) {
      setMessage(err.message)
    }
  }

  async function handleSubmit(e) {
    e.preventDefault()
    try {
      setMessage('')
      if (isRegister) await createUserWithEmailAndPassword(auth, email, pass)
      else await signInWithEmailAndPassword(auth, email, pass)
      navigate('/', { replace: true })
    } catch (err) {
      setMessage(err.message)
    }
  }

  return (
    <div className="min-h-[70vh] flex items-center justify-center">
      <div className="glass p-8 max-w-md w-full">
        <h2 className="text-2xl font-bold mb-4">Gerenciamento Financeiro</h2>
        <p className="text-white/65 text-sm mb-4">Acesse sua conta e mantenha caixa e investimentos organizados.</p>
        {message && <div className="status-banner mb-4">{message}</div>}
        <form onSubmit={handleSubmit} className="space-y-3">
          <input className="input-glass" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <input className="input-glass" placeholder="Senha" type="password" value={pass} onChange={(e) => setPass(e.target.value)} />
          <div className="flex gap-2">
            <button className="btn-login-small w-1/2" type="submit">{isRegister ? 'Registrar' : 'Entrar'}</button>
            <button type="button" className="btn-google-small w-1/2" onClick={handleGoogle}>Entrar com Google</button>
          </div>
          <div>
            <button type="button" className="text-sm underline" onClick={() => setIsRegister((s) => !s)}>
              {isRegister ? 'Já tem conta? Entrar' : 'Criar conta'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
