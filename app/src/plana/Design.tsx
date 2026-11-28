import { useEffect, useRef, useState } from 'react'
import { saveSettings, showToast } from '../core'
import { TILES, resolveTiles } from './tiles'
import { Icon } from './PlanAIcon'
import { Button, Card, Empty, Input } from './ui'
import {
  QUICK_LABELS, TODAY_LABELS, moveId, resolveHomeLayout, toggleId, type HomeLayout,
} from './homeLayout'

const TABS = [
  { k: 'today', t: '首页概览' },
  { k: 'quick', t: '快捷开始' },
  { k: 'todo', t: '今日待办' },
  { k: 'features', t: '功能卡片' },
]

function CustomRow({ name, sub, hidden, first, last, onUp, onDown, onToggle, onEdit }: any) {
  return (
    <div className={'custom-row' + (hidden ? ' is-hidden' : '')}>
      <span className="row-icon" style={{ width: 30, height: 30 }}><Icon name="grid" size={14} /></span>
      <span className="grow"><b>{name}</b><small>{sub}</small></span>
      <button type="button" className="custom-btn" disabled={first} onClick={onUp} aria-label="上移">↑</button>
      <button type="button" className="custom-btn" disabled={last} onClick={onDown} aria-label="下移">↓</button>
      {onEdit && <button type="button" className="custom-btn" onClick={onEdit} aria-label="编辑">✎</button>}
      <button type="button" className="custom-btn custom-toggle" onClick={onToggle}>{hidden ? '显示' : '隐藏'}</button>
    </div>
  )
}

export function DesignPage({ data }: any) {
  const checkins = data.checkins || []
  const checkinIds = checkins.map((c: any) => c.id)
  const [tab, setTab] = useState('today')
  const [layout, setLayout] = useState<HomeLayout>(() => resolveHomeLayout(data.setting?.homeLayout, checkinIds))
  const [tiles, setTiles] = useState<any[]>(() => resolveTiles(data.setting?.tiles))
  const [editTile, setEditTile] = useState<any>(null)
  const [newLink, setNewLink] = useState<any>(null)
  const [busy, setBusy] = useState(false)
  const sig = JSON.stringify({ h: data.setting?.homeLayout || null, t: data.setting?.tiles || null, c: checkinIds })
  const sigRef = useRef(sig)
  useEffect(() => {
    if (sigRef.current === sig) return
    sigRef.current = sig
    setLayout(resolveHomeLayout(data.setting?.homeLayout, checkinIds))
    setTiles(resolveTiles(data.setting?.tiles))
  }, [sig])
  const saveLayout = async (next: HomeLayout) => {
    setLayout(next); setBusy(true)
    try { await saveSettings({ homeLayout: next }) } catch { showToast('没保存上，稍后再试') }
    setBusy(false)
  }
  const saveTiles = async (next: any[]) => {
    setTiles(next); setBusy(true)
    try { await saveSettings({ tiles: next.length ? next : [] }) } catch { showToast('没保存上，稍后再试') }
    setBusy(false)
  }
  const section = tab === 'features' ? null : layout[tab as 'today' | 'quick' | 'todo']
  const labels = tab === 'today' ? TODAY_LABELS : tab === 'quick' ? QUICK_LABELS : tab === 'todo' ? Object.fromEntries(checkins.map((c: any) => [c.id, { t: c.name, sub: c.emoji || '打卡' }])) : {}
  const ids = section ? (tab === 'todo' ? section.order.filter((id: string) => checkinIds.includes(id)) : section.order) : []
  const update = (next: any) => { if (section) saveLayout({ ...layout, [tab]: next }) }
  return (
    <>
      <div className="screen-head"><p className="screen-sub">首页显示什么，由你们决定。</p><Button size="small" ghost disabled={busy} onClick={() => {
        const next = resolveHomeLayout(null, checkinIds)
        saveLayout(next)
      }}>恢复默认</Button></div>
      <Card className="design-intro"><span className="row-icon"><Icon name="settings" size={16} /></span><div className="grow"><b>小岛设计</b><div className="mut">调整首页概览、快捷开始和今日待办；功能卡片决定「全部功能」。</div></div></Card>
      <div className="album-tabs design-tabs" role="tablist">
        {TABS.map((t) => <button key={t.k} className={'album-tab' + (tab === t.k ? ' is-active' : '')} role="tab" aria-selected={tab === t.k} onClick={() => setTab(t.k)}>{t.t}</button>)}
      </div>

      {tab !== 'features' && <div className="design-panel">
        <p className="custom-label">{tab === 'today' ? '首页概览' : tab === 'quick' ? '快捷开始' : '今日待办'}</p>
        <div className="custom-list">
          {section && ids.map((id: string, i: number) => (
            <CustomRow key={id} name={labels[id]?.t || id} sub={labels[id]?.sub || ''} hidden={section?.hidden.includes(id)}
              first={i === 0} last={i === ids.length - 1}
              onUp={() => update(moveId(section!, id, -1))} onDown={() => update(moveId(section!, id, 1))}
              onToggle={() => update(toggleId(section!, id))} />
          ))}
          {!ids.length && <Empty>{tab === 'todo' ? '还没有打卡计划。' : '这里还没有可以调整的项。'}</Empty>}
        </div>
        {tab === 'todo' && <p className="dropzone-note">待办来自「打卡计划」，这里只调整首页显示顺序。</p>}
      </div>}

      {tab === 'features' && <>
        <div className="custom-list design-feature-list">
          {tiles.map((t: any, i: number) => (
            <CustomRow key={t.k} name={t.t} sub={t.s || t.url || '功能'} hidden={false}
              first={i === 0} last={i === tiles.length - 1}
              onUp={() => { const n = [...tiles]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; saveTiles(n) }}
              onDown={() => { const n = [...tiles]; [n[i + 1], n[i]] = [n[i], n[i + 1]]; saveTiles(n) }}
              onEdit={() => setEditTile({ ...t, idx: i })}
              onToggle={() => saveTiles(tiles.filter((x: any) => x.k !== t.k))} />
          ))}
          {!tiles.length && <Empty>功能卡片为空，恢复默认即可。</Empty>}
        </div>
        <div className="screen-actions" style={{ marginTop: 10 }}>
          <Button size="small" ghost onClick={() => setNewLink({ ic: '🔗', t: '', url: '' })}>添加链接</Button>
          <Button size="small" ghost onClick={() => saveTiles(TILES.map((t) => ({ ...t })))}>恢复功能卡片</Button>
        </div>
        {editTile && <Card style={{ marginTop: 12 }}>
          <div className="field"><label>名称</label><Input value={editTile.t} onChange={(e) => setEditTile({ ...editTile, t: e.target.value })} /></div>
          <div className="field"><label>图标</label><Input value={editTile.ic || ''} onChange={(e) => setEditTile({ ...editTile, ic: e.target.value })} /></div>
          <div className="field"><label>副标题</label><Input value={editTile.s || ''} onChange={(e) => setEditTile({ ...editTile, s: e.target.value })} /></div>
          {editTile.url !== undefined && <div className="field"><label>链接</label><Input value={editTile.url || ''} onChange={(e) => setEditTile({ ...editTile, url: e.target.value })} placeholder="https://..." /></div>}
          <div className="sheet-actions"><Button ghost onClick={() => setEditTile(null)}>取消</Button><Button type="primary" onClick={() => { if (!editTile.t?.trim()) return; const n = [...tiles]; n[editTile.idx] = { ...editTile, t: editTile.t.trim() }; delete n[editTile.idx].idx; saveTiles(n); setEditTile(null) }}>保存</Button></div>
        </Card>}
        {newLink && <Card style={{ marginTop: 12 }}>
          <div className="field"><label>链接名称</label><Input value={newLink.t} onChange={(e) => setNewLink({ ...newLink, t: e.target.value })} /></div>
          <div className="field"><label>图标</label><Input value={newLink.ic} onChange={(e) => setNewLink({ ...newLink, ic: e.target.value })} /></div>
          <div className="field"><label>网址</label><Input value={newLink.url} onChange={(e) => setNewLink({ ...newLink, url: e.target.value })} placeholder="https://..." /></div>
          <div className="sheet-actions"><Button ghost onClick={() => setNewLink(null)}>取消</Button><Button type="primary" onClick={() => { const name = String(newLink.t || '').trim(); const url = String(newLink.url || '').trim(); if (!name) { showToast('给链接起个名字'); return } if (!/^https?:\/\//i.test(url)) { showToast('网址要以 http:// 或 https:// 开头'); return } saveTiles([...tiles, { k: 'cus-' + Date.now().toString(36), ic: newLink.ic || '🔗', t: name, s: '外部链接', url }]); setNewLink(null) }}>添加</Button></div>
        </Card>}
      </>}
    </>
  )
}
