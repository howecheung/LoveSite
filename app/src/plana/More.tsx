import { useEffect, useState } from 'react'
import { pb, quiet, saveSettings, showToast, LS } from '../core'
import { APP_VER, daysSince, today } from '../shared'
import { Icon } from './PlanAIcon'
import { Avatar, Button, Card, Empty, Input, SectionHead } from './ui'

export function MorePage({ data, me, go, setModal, theme, setTheme, mode, setMode, imgQ, setImgQ, onOut }: any) {
  const [rem, setRem] = useState(() => LS.get('ai-remind') === '1')
  const s = data.setting || {}
  const row = (ic: string, t: string, v: string, act?: () => void) => (
    <button type="button" className="setting-row" onClick={act}>
      <span className="row-icon"><Icon name={ic} size={17} /></span>
      <span className="grow">{t}</span><span className="row-value">{v}</span><Icon name="chevron" size={14} />
    </button>
  )
  const askRemind = async () => {
    if (!('Notification' in window)) { showToast('这个浏览器不支持通知'); return }
    try {
      const p = await Notification.requestPermission()
      LS.set('ai-remind', p === 'granted' ? '1' : '0')
      setRem(p === 'granted')
      showToast(p === 'granted' ? '已开启每日提醒' : '没拿到通知权限')
    } catch (e) { quiet(e) }
  }
  const exportAll = async () => {
    const keys = ['settings', 'members', 'diaries', 'albums', 'wishes', 'moments', 'checkins', 'ckrecords', 'messages', 'comments', 'gmk', 'c4', 'fly', 'gmkr', 'c4r', 'flyr']
    const out: any = { v: APP_VER, at: new Date().toISOString() }
    for (const k of keys) {
      try {
        const rows = await pb.collection(k).getFullList()
        if (k === 'members') out[k] = rows.map((r: any) => { const c = { ...r }; delete c.tokenKey; return c })
        else if (k === 'settings') out[k] = rows.map((r: any) => { const c = { ...r }; delete c.lockHash; delete c.lockSalt; delete c.lockOn; return c })
        else out[k] = rows
      } catch { out[k] = [] }
    }
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' }))
    a.download = `lovesite-${today()}.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
    showToast('已导出，文件在下载里')
  }
  const importAll = async (file: File) => {
    let n = 0
    try {
      const j = JSON.parse(await file.text())
      for (const k of Object.keys(j)) {
        if (k === 'v' || k === 'at' || !Array.isArray(j[k])) continue
        if (k === 'settings') {
          const raw = j[k][0]
          if (raw) { const r: any = { ...raw }; delete r.id; delete r.collectionId; delete r.collectionName; delete r.created; delete r.updated; try { await saveSettings(r); n++ } catch {} }
          continue
        }
        for (const raw of j[k]) {
          const r: any = { ...raw }
          delete r.collectionId; delete r.collectionName; delete r.created; delete r.updated; delete r.tokenKey
          const id = r.id; delete r.id
          try { await pb.collection(k).update(id, r); n++ } catch { try { await pb.collection(k).create(id ? { ...r, id } : r); n++ } catch {} }
        }
      }
      showToast(`已导入 ${n} 条记录`)
      setTimeout(() => location.reload(), 600)
    } catch (e) { quiet(e) }
  }
  return (
    <>
      <Card className="profile-card">
        <Avatar rec={me} size={52} fallback="heart" />
        <div className="profile-copy"><b>{me?.nickName || me?.username || '我'}</b><small>和小岛在一起第 {s.startDate ? daysSince(s.startDate) : 0} 天</small></div>
        <Button size="small" onClick={() => setModal('profile')}>编辑</Button>
      </Card>

      <p className="setting-label">外观</p>
      <Card className="setting-group">
        <div className="setting-row" style={{ cursor: 'default' }}><span className="row-icon"><Icon name="heart" size={17} /></span><span className="grow">配色主题</span><span className="chips"><button className={'chip' + (theme === 'island' ? ' is-active' : '')} onClick={() => setTheme('island')}>森绿</button><button className={'chip' + (theme === 'rose' ? ' is-active' : '')} onClick={() => setTheme('rose')}>玫瑰</button></span></div>
        <div className="setting-row" style={{ cursor: 'default' }}><span className="row-icon"><Icon name={mode === 'dark' ? 'heart-fill' : 'heart'} size={17} /></span><span className="grow">外观模式</span><span className="chips"><button className={'chip' + (mode === 'light' ? ' is-active' : '')} onClick={() => setMode('light')}>浅色</button><button className={'chip' + (mode === 'dark' ? ' is-active' : '')} onClick={() => setMode('dark')}>深色</button><button className={'chip' + (mode === 'auto' ? ' is-active' : '')} onClick={() => setMode('auto')}>跟随</button></span></div>
        {row('image', '图片质量', imgQ === 'hd' ? '高清' : '省流', () => setImgQ((x: string) => x === 'hd' ? 'lite' : 'hd'))}
      </Card>

      <p className="setting-label">我们</p>
      <Card className="setting-group">
        {row('write', '我的资料', me?.nickName || '', () => setModal('profile'))}
        {row('info', '关于我们', s.names || '未设置', () => setModal('about'))}
        {row('settings', '小岛设计', '首页卡片 · 功能入口', () => go('design'))}
      </Card>

      <p className="setting-label">功能</p>
      <Card className="setting-group">
        {row('write', '站点名称', s.siteName || 'LoveSite', () => setModal('sitename'))}
        {row('lock', '私密口令', s.lockOn ? '已启用' : '未启用', () => setModal('lockSet'))}
        {row('bell', '每日提醒', rem ? '已开启' : '未开启', askRemind)}
      </Card>

      <p className="setting-label">数据</p>
      <Card className="setting-group">
        {row('archive', '数据备份', '完整备份 · WebDAV', () => go('backup'))}
        {row('download', '导出数据', 'JSON · 不含图片与锁配置', exportAll)}
        {row('archive', '导入数据', '从 JSON 恢复记录', () => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'application/json'; i.onchange = () => { const f = i.files?.[0]; if (f) importAll(f) }; i.click() })}
        {row('settings', '刷新数据', '', () => location.reload())}
      </Card>

      <Card style={{ textAlign: 'center', marginTop: 14 }}>
        <div className="mut" style={{ marginBottom: 10 }}>当前登录：{me?.nickName || me?.username}</div>
        <Button danger onClick={onOut}>退出登录</Button>
        <div className="mut" style={{ marginTop: 12, fontSize: 11 }}>LoveSite · PocketBase + React + Plan A · {APP_VER}</div>
      </Card>
    </>
  )
}

export function BackupPage({ reload }: any) {
  const [c, setC] = useState<any>(null)
  const [files, setFiles] = useState<any[]>([])
  const [busy, setBusy] = useState('')
  const [msg, setMsg] = useState<any>(null)
  const mb = (n: number) => (n / 1024 / 1024).toFixed(2) + ' MB'
  const get = () => pb.collection('bkcfg').getFullList().then((r: any) => r[0] || null).then((r: any) => setC({ ...(r || {}), auto: r ? !!r.auto : true, hasSaved: !!(r && (r.webdavUrl || r.webdavUser)) })).catch((e: any) => setMsg({ ok: false, text: '读取备份设置失败：' + String(e?.message || e) }))
  const call = async (path: string, method = 'GET') => {
    try { return { ok: true, j: await pb.send(path, { method }) } } catch (e: any) {
      const s = e?.status || 0
      const text = s === 401 ? '登录已过期，请退出后重新登录' : s === 403 ? '没有权限' : s === 404 ? '接口不存在：pb_hooks 没加载？' : (e?.response?.message || e?.message || String(e))
      return { ok: false, s, text }
    }
  }
  const list = () => call('/api/ai/backup/list').then((r) => { if (r.ok) setFiles(r.j.items || []); else setMsg({ ok: false, text: `读取备份列表失败：${r.text}` }) })
  useEffect(() => { get(); list() }, [])
  const save = async (patch: any, toast = '已保存') => {
    setBusy('save'); setMsg(null)
    try {
      const body: any = { ...patch }
      if ('passDraft' in body) { if (body.passDraft) body.webdavPass = body.passDraft; delete body.passDraft }
      await pb.send('/api/ai/backup/save', { method: 'POST', body })
      await get(); setMsg({ ok: true, text: toast })
    } catch (e: any) { setMsg({ ok: false, text: String(e?.message || e) }) }
    setBusy('')
  }
  const run = async () => {
    setBusy('run'); setMsg(null)
    const r = await call('/api/ai/backup/run', 'POST')
    if (!r.ok) setMsg({ ok: false, text: '备份失败：' + r.text })
    else { let text = `已生成 ${r.j.name}（${mb(r.j.size)}）`; if (r.j.pushed) text += r.j.pushed.ok ? '，已上传 WebDAV' : `，WebDAV 上传失败（HTTP ${r.j.pushed.status}）`; setMsg({ ok: true, text }); list(); reload() }
    setBusy('')
  }
  const testDav = async () => {
    setBusy('dav'); setMsg(null)
    const r = await call('/api/ai/backup/test-dav', 'POST')
    if (!r.ok) setMsg({ ok: false, text: '测试失败：' + r.text })
    else setMsg(r.j.ok ? { ok: true, text: `WebDAV 可用（HTTP ${r.j.status}）` } : { ok: false, text: `连接失败（HTTP ${r.j.status}）：${r.j.error || ''}` })
    setBusy('')
  }
  const push = async (name: string) => {
    setBusy('push-' + name); setMsg(null)
    const r = await call('/api/ai/backup/upload?name=' + encodeURIComponent(name), 'POST')
    if (!r.ok) setMsg({ ok: false, text: '上传失败：' + r.text })
    else setMsg(r.j.ok ? { ok: true, text: '已上传 ' + name } : { ok: false, text: `上传失败（HTTP ${r.j.status}）：${r.j.error || ''}` })
    setBusy('')
  }
  const del = async (name: string) => {
    if (!confirm(`确定删除备份 ${name}？删除后无法从页面恢复。`)) return
    setBusy('del-' + name); setMsg(null)
    const r = await call('/api/ai/backup/delete?name=' + encodeURIComponent(name), 'POST')
    if (!r.ok) setMsg({ ok: false, text: '删除失败：' + r.text })
    else { setMsg({ ok: true, text: '已删除 ' + name }); list() }
    setBusy('')
  }
  if (!c) return <Card><Empty>{msg ? `读取备份设置失败：${msg.text}` : '载入中…'}</Empty></Card>
  return (
    <>
      <div className="screen-head"><p className="screen-sub">把整座小岛打包带走。</p><Button type="primary" size="small" loading={busy === 'run'} onClick={run}><Icon name="archive" size={14} /> 立即备份</Button></div>
      {msg && <div className="login-err" style={{ color: msg.ok ? 'var(--ok)' : 'var(--danger)' }}>{msg.ok ? '✓ ' : '✗ '}{msg.text}</div>}
      <Card>
        <SectionHead title="完整备份" />
        <p className="mut" style={{ lineHeight: 1.8, margin: 0 }}>打包整个 pb_data：数据库 + 所有上传的照片/头像，生成 PocketBase 备份 zip。</p>
      </Card>
      <Card style={{ marginTop: 12 }}>
        <SectionHead title="WebDAV 异地备份" meta={c.auto ? '自动上传' : '手动'} />
        <label className="checkline"><input type="checkbox" checked={!!c.auto} onChange={(e) => save({ auto: e.target.checked }, e.target.checked ? '已开启自动上传' : '已关闭自动上传')} />备份后自动上传</label>
        <div className="field"><label>地址</label><Input placeholder="http://192.0.2.10:5005/站点备份" value={c.webdavUrl || ''} onChange={(e) => setC({ ...c, webdavUrl: e.target.value })} /></div>
        <div className="field"><label>账号</label><Input placeholder="飞牛登录名" value={c.webdavUser || ''} onChange={(e) => setC({ ...c, webdavUser: e.target.value })} /></div>
        <div className="field"><label>密码</label><Input type="password" placeholder={c.hasSaved ? '已保存过配置，留空则不改' : '密码（保存后不再显示）'} value={c.passDraft || ''} onChange={(e) => setC({ ...c, passDraft: e.target.value })} /></div>
        <div className="field"><label>远程子目录</label><Input placeholder="/ai-couple" value={c.webdavDir || ''} onChange={(e) => setC({ ...c, webdavDir: e.target.value })} /></div>
        <div className="dropzone-note">飞牛 WebDAV 根目录不可写，地址要落在共享文件夹内。</div>
        <div className="sheet-actions"><Button ghost loading={busy === 'dav'} onClick={testDav}>测试连接</Button><Button type="primary" loading={busy === 'save'} onClick={() => save({ webdavUrl: c.webdavUrl, webdavUser: c.webdavUser, passDraft: c.passDraft, webdavDir: c.webdavDir })}>保存设置</Button></div>
      </Card>
      <Card style={{ marginTop: 12 }}>
        <SectionHead title={`备份文件（${files.length}）`} />
        {files.map((f: any) => <div className="li" key={f.name}><span className="dot"><Icon name="archive" size={16} /></span><span className="grow"><b style={{ fontSize: 12.5 }}>{f.name}</b><div className="mut">{f.at} · {mb(f.size)}</div></span><div className="bkacts">{c.webdavUrl && <Button size="small" ghost loading={busy === 'push-' + f.name} onClick={() => push(f.name)}>上传</Button>}<Button size="small" danger loading={busy === 'del-' + f.name} onClick={() => del(f.name)}>删除</Button></div></div>)}
        {!files.length && <Empty>还没有备份文件。</Empty>}
      </Card>
    </>
  )
}
