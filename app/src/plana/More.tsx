import { useEffect, useState } from 'react'
import { pb, quiet, saveSettings, showToast, LS } from '../core'
import { APP_VER, daysSince, today } from '../shared'
import { Icon } from './PlanAIcon'
import { Avatar, Button, Card, Empty, Input, SectionHead } from './ui'

export function MorePage({ data, me, go, setModal, theme, setTheme, mode, setMode, imgQ, setImgQ, onOut }: any) {
  const [rem, setRem] = useState(() => LS.get('ai-remind') === '1')
  const s = data.setting || {}
  const partner = String(s.names || '').split('&')[1]?.trim() || (data.members || []).find((m: any) => m.id !== me?.id)?.nickName || s.girlName || '对方'
  const row = (ic: string, t: string, v: string, act?: () => void, sub?: string) => (
    <button type="button" className="setting-row" onClick={act}>
      <span className="row-icon"><Icon name={ic} size={17} /></span>
      <span className="grow"><b>{t}</b>{sub && <small>{sub}</small>}</span><span className="row-value">{v}</span><Icon name="chevron" size={14} />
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
      <div className="screen-head">
        <p className="screen-sub">账号、外观和数据，都在这里。</p>
        <Button size="small" onClick={() => setModal('allFeatures')}><Icon name="grid" size={14} /> 全部功能</Button>
      </div>
      <Card className="profile-card">
        <Avatar rec={me} size={56} fallback="heart" />
        <div className="profile-copy"><b>{me?.nickName || me?.username || '我'}</b><small>和{partner}在一起第 {s.startDate ? daysSince(s.startDate).toLocaleString('zh-CN') : 0} 天</small></div>
        <Button size="small" onClick={() => setModal('profile')}>编辑</Button>
      </Card>

      <p className="setting-label">外观</p>
      <Card className="appearance">
        <div className="appearance-row">
          <div><b>配色主题</b><small>森绿 / 玫瑰奶油</small></div>
          <div className="segmented" role="group" aria-label="配色主题">
            <button type="button" className={'seg-btn' + (theme === 'island' ? ' is-active' : '')} aria-pressed={theme === 'island'} onClick={() => setTheme('island')}>森绿</button>
            <button type="button" className={'seg-btn' + (theme === 'rose' ? ' is-active' : '')} aria-pressed={theme === 'rose'} onClick={() => setTheme('rose')}>玫瑰</button>
          </div>
        </div>
        <div className="appearance-row">
          <div><b>外观模式</b><small>跟随系统会自动切换</small></div>
          <div className="segmented" role="group" aria-label="外观模式">
            <button type="button" className={'seg-btn' + (mode === 'light' ? ' is-active' : '')} aria-pressed={mode === 'light'} onClick={() => setMode('light')}>浅色</button>
            <button type="button" className={'seg-btn' + (mode === 'dark' ? ' is-active' : '')} aria-pressed={mode === 'dark'} onClick={() => setMode('dark')}>深色</button>
            <button type="button" className={'seg-btn' + (mode === 'auto' ? ' is-active' : '')} aria-pressed={mode === 'auto'} onClick={() => setMode('auto')}>跟随系统</button>
          </div>
        </div>
        <div className="appearance-row">
          <div><b>图片质量</b><small>高清更清晰，省流加载更快</small></div>
          <div className="segmented" role="group" aria-label="图片质量">
            <button type="button" className={'seg-btn' + (imgQ === 'hd' ? ' is-active' : '')} aria-pressed={imgQ === 'hd'} onClick={() => setImgQ('hd')}>高清</button>
            <button type="button" className={'seg-btn' + (imgQ === 'lite' ? ' is-active' : '')} aria-pressed={imgQ === 'lite'} onClick={() => setImgQ('lite')}>省流</button>
          </div>
        </div>
      </Card>

      <p className="setting-label">我们</p>
      <Card className="setting-group">
        {row('write', '我的资料', me?.nickName || '', () => setModal('profile'), '头像、昵称和密令')}
        {row('info', '关于我们', s.names || '未设置', () => go('about'), '两个人的名字和故事')}
        {row('settings', '小岛设计', '自定义', () => go('design'), '首页概览、快捷开始与待办')}
      </Card>

      <p className="setting-label">小岛设置</p>
      <Card className="setting-group">
        {row('write', '站点名称', s.siteName || 'LoveSite', () => setModal('sitename'), '小岛在浏览器里的名字')}
        {row('lock', '私密口令', s.lockOn ? '已启用' : '未启用', () => setModal('lockSet'), '给私密日常加一层门')}
        {row('bell', '每日提醒', rem ? '已开启' : '未开启', askRemind, '纪念日、打卡和对方的更新')}
      </Card>

      <p className="setting-label">数据</p>
      <Card className="setting-group">
        {row('archive', '数据备份', '完整备份 · WebDAV', () => go('backup'), '完整备份和 WebDAV 异地备份')}
        {row('download', '导出数据', 'JSON', exportAll, 'JSON 记录，不含图片文件')}
        {row('archive', '导入数据', '从 JSON 恢复', () => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'application/json'; i.onchange = () => { const f = i.files?.[0]; if (f) importAll(f) }; i.click() }, '用之前的 JSON 恢复记录')}
        {row('settings', '刷新数据', '', () => location.reload(), '重新从服务器拉取最新内容')}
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
