import { useState } from 'react'
import { ArrowLeft, ArrowRight, Shield, Eye, EyeOff } from 'lucide-react'
import { analyticsRequest } from '../api'
import Brand from './Brand'
import '../analytics.css'

export default function Login({ checking = false, onLogin, error: connectionError }) {
    const [username, setUsername] = useState('')
    const [password, setPassword] = useState('')
    const [visible, setVisible] = useState(false)
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState('')
    const submit = async (event) => {
        event.preventDefault()
        setBusy(true)
        setError('')
        try {
            const session = await analyticsRequest('/login', {
                method: 'POST',
                body: JSON.stringify({ username, password }),
            })
            setPassword('')
            onLogin(session)
        } catch (e) {
            setError(e.message)
        } finally {
            setBusy(false)
        }
    }
    return (
        <div className="an-login-page">
            <header className="an-login-header">
                <Brand />
                <a href="/" className="an-text-link">
                    <ArrowLeft size={15} /> Volver al inicio
                </a>
            </header>
            <main className="an-login-card">
                <span className="an-eyebrow">CHROMASENSE / ACCESO PRIVADO</span>
                <div className="an-login-symbol">
                    <Shield size={28} strokeWidth={1.3} />
                </div>
                <h1>
                    Tu espacio
                    <br />
                    <span>de análisis.</span>
                </h1>
                {checking ? (
                    <p role="status">Comprobando la sesión…</p>
                ) : (
                    <>
                        <p>
                            Los datos cuentan una historia.
                            <br />
                            Inicia sesión para explorar la tuya.
                        </p>
                        <form onSubmit={submit}>
                            <label htmlFor="analytics-user">Usuario</label>
                            <input
                                id="analytics-user"
                                name="username"
                                autoComplete="username"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                required
                                maxLength={100}
                                autoFocus
                                disabled={busy}
                            />
                            <label htmlFor="analytics-password">Contraseña</label>
                            <div className="an-password">
                                <input
                                    id="analytics-password"
                                    name="password"
                                    autoComplete="current-password"
                                    type={visible ? 'text' : 'password'}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    required
                                    maxLength={256}
                                    disabled={busy}
                                />
                                <button
                                    type="button"
                                    aria-label={
                                        visible ? 'Ocultar contraseña' : 'Mostrar contraseña'
                                    }
                                    onClick={() => setVisible(!visible)}
                                >
                                    {visible ? <EyeOff size={17} /> : <Eye size={17} />}
                                </button>
                            </div>
                            {(error || connectionError) && (
                                <div className="an-alert" role="alert">
                                    {error || connectionError}
                                </div>
                            )}
                            <button className="an-primary" disabled={busy} type="submit">
                                {busy ? 'Verificando…' : 'Iniciar sesión'}
                                <ArrowRight size={17} />
                            </button>
                        </form>
                        <div className="an-login-footer">
                            <Shield size={12} /> Acceso exclusivo para administración
                        </div>
                    </>
                )}
            </main>
            <footer className="an-login-bottom">CHROMASENSE · ESTUDIO DE DATOS</footer>
        </div>
    )
}
