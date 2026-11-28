import { useState } from 'react'
import { pb } from '../core'
import { Icon } from './PlanAIcon'
import { Button } from './ui'

export function Login({ onOK }: { onOK: () => void }) {
  const [u, setU] = useState('')
  const [p, setP] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async () => {
    setErr('')
    const id = u.trim(), pw = p.trim()
    if (!id || !pw) { setErr('账号和密令都要填'); return }
    setBusy(true)
    try { await pb.collection('members').authWithPassword(id, pw); onOK() }
    catch { setErr('账号或密令不对，再试试') }
    setBusy(false)
  }
  return (
    <div className="app login-app" data-theme="island" data-mode="light" data-device="mobile">
      <div className="login-screen">
        <div className="login-deco a" aria-hidden="true" />
        <div className="login-deco b" aria-hidden="true" />
        <form className="login-card" onSubmit={(e) => { e.preventDefault(); submit() }}>
          <div className="login-mark"><Icon name="leaf-heart" size={34} /></div>
          <h1>LoveSite</h1>
          <p className="login-quote">爱是相伴，此心安处是吾乡</p>
          <div className="field">
            <label htmlFor="login-user">账号</label>
            <input id="login-user" className="input" autoComplete="username" value={u} onChange={(e) => setU(e.target.value)} placeholder="你们的名字" autoFocus />
          </div>
          <div className="field">
            <label htmlFor="login-pass">密令</label>
            <input id="login-pass" className="input" type="password" autoComplete="current-password" value={p} onChange={(e) => setP(e.target.value)} placeholder="悄悄进来" onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); submit() } }} />
          </div>
          {err && <div className="login-err">{err}</div>}
          <Button type="primary" block loading={busy} onClick={submit}>上岛</Button>
          <div className="login-foot">only for us · 悄悄进来</div>
        </form>
      </div>
    </div>
  )
}
