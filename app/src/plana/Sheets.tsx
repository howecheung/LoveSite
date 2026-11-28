import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { pb, saveSettings, showToast } from '../core'
import { SS } from '../core'
import { compressImg, dayStr, daysSince, fmtDT, MAX_ALBUM_PHOTOS, MOOD_CN, MOODS, today, buildNotices, clearNotices } from '../shared'
import { hashPwd, newSalt, readExif, sha256 } from '../utils'
import { resolveTiles } from './tiles'
import { Icon } from './PlanAIcon'
import { Avatar, Button, Input, Tag } from './ui'
import { commentsFor } from './selectors'

const TITLE: Record<string, [string, string]> = {
  diary: ['写日常', '把今天收进小岛。'],
  'diary-edit': ['编辑日常', '修改这篇记录。'],
  album: ['发布动态', '选几张照片，留一个瞬间。'],
  'album-edit': ['编辑相册', '改名、备注或换封面。'],
  wish: ['添加约定', '写一件想一起做的事。'],
  message: ['写留言', '每天一句，留给对方。'],
  'wish-edit': ['编辑约定', '修改这件事。'],
  moment: ['添加日子', '把重要的日子钉在这里。'],
  'moment-edit': ['编辑日子', '修改纪念日。'],
  checkin: ['新打卡计划', '每天坚持一点点。'],
  'checkin-more': ['打卡记录', '最近 30 天。'],
  'msg-del': ['删除祝福', '删除后不可恢复。'],
  profile: ['我的资料', '头像、昵称和密令。'],
  about: ['关于我们', '两个人的名字和故事。'],
  sitename: ['站点名称', '小岛在浏览器里的名字。'],
  appearance: ['外观模式', '浅色、深色，或跟随系统。'],
  lockIn: ['解锁私密内容', '输入口令后，本次会话不再询问。'],
  lockSet: ['私密口令', '给私密日常加一道锁。'],
  search: ['搜索小站', '找一段记录。'],
  notice: ['提醒', '今天值得记住的事。'],
  days: ['恋爱天数', '从在一起那天开始算。'],
  allFeatures: ['全部功能', '小岛上的所有入口。'],
  comments: ['评论', '说点悄悄话。'],
}

function Sheet({ kind, onClose, children }: { kind: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [title, sub] = TITLE[kind] || ['小岛', '']
  useEffect(() => {
    const app = document.querySelector('.app')
    app?.classList.add('is-overlay')
    const t = setTimeout(() => {
      const el = ref.current?.querySelector('[data-autofocus]') as HTMLElement | null
      el?.focus({ preventScroll: true })
    }, 40)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); onClose() }
      if (e.key !== 'Tab' || !ref.current) return
      const f = Array.from(ref.current.querySelectorAll<HTMLElement>('button:not([disabled]),[href],input:not([disabled]),textarea:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])')).filter((x) => x.offsetParent !== null)
      if (!f.length) return
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus() }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus() }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      clearTimeout(t)
      app?.classList.remove('is-overlay')
      document.removeEventListener('keydown', onKey)
    }
  }, [onClose])
  return (
    <div className="overlay is-open" role="dialog" aria-modal="true" aria-label={title} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="sheet" ref={ref}>
        <span className="sheet-handle" aria-hidden="true" />
        <div className="sheet-head">
          <div className="grow"><h2>{title}</h2>{sub && <p>{sub}</p>}</div>
          <button type="button" className="sheet-close" aria-label="关闭" onClick={onClose}><Icon name="close" size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function ModalHost({ kind, rec, data, me, unlocked, close, reload, go, setUnlocked, mode, setMode }: any) {
  const [f, setF] = useState<any>({})
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    const s = data?.setting || {}
    setF({})
    if (kind === 'about') setF({ names: s.names || '', startDate: dayStr(s.startDate), quote: s.quote || '', story: s.story || '', boyName: s.boyName || '男孩', girlName: s.girlName || '女孩' })
    if (kind === 'profile') setF({ nickName: me?.nickName || '' })
    if (kind === 'diary') setF({ text: '', mood: 'happy', private: false, title: '' })
    if (kind === 'sitename') setF({ siteName: s.siteName || '' })
    if (kind === 'moment') setF({ yearly: true, lunar: false })
    if (kind === 'lockSet') setF({ p1: '', p2: '', on: !!s.lockOn })
    if (kind === 'diary-edit' && rec) setF({ title: rec.title || '', text: rec.text || '', mood: rec.mood || 'happy', private: !!rec.private })
    if (kind === 'album-edit' && rec) setF({ name: rec.name || '', note: rec.note || '', cover: rec.cover || '' })
    if (kind === 'wish-edit' && rec) setF({ text: rec.text || '' })
    if (kind === 'message') setF({ text: '' })
    if (kind === 'moment-edit' && rec) {
      const md = String(rec.lunarMD || '').split('-')
      setF({ name: rec.name || '', lunar: !!rec.lunar, lm: md[0] || '', ld: md[1] || '', day: dayStr(rec.day), yearly: rec.yearly !== false, emoji: rec.emoji || '💗', note: rec.note || '' })
    }
    if (kind === 'checkin-more' && rec) setF({})
    if (kind === 'comments') setF({ text: '' })
  }, [kind, rec, data, me])

  const save = async (fn: () => Promise<any>) => {
    setBusy(true)
    try { await fn(); await reload(); close() } catch (e: any) {
      const inner: any = e?.data?.data || e?.data || {}
      const det = Object.entries(inner).map(([, v]: any) => (v && typeof v === 'object' ? (v.message || JSON.stringify(v)) : String(v))).filter((x: string) => x && !/failed to create|failed to update/i.test(x)).join('；')
      showToast(det ? `没存上：${det.slice(0, 60)}` : `没存上：${String(e?.message || e).slice(0, 40)}`)
    }
    setBusy(false)
  }
  const del = (col: string, id: string, label: string) => {
    if (!confirm(`确定删除这条${label}吗？删了就找不回来了。`)) return
    save(async () => {
      const cleanup = async (name: string, filter: string) => {
        const rows = await pb.collection(name).getFullList({ filter }).catch(() => [])
        for (const r of rows as any[]) await pb.collection(name).delete(r.id).catch(() => {})
      }
      if (col === 'diaries') await cleanup('comments', `diary='${id}'`)
      if (col === 'checkins') await cleanup('ckrecords', `plan='${id}'`)
      await pb.collection(col).delete(id)
    })
  }
  const input = (key: string, label: string, props: any = {}) => {
    const { auto, ...rest } = props
    return <div className="field"><label>{label}</label><Input data-autofocus={auto ? '' : undefined} value={f[key] || ''} onChange={(e) => setF({ ...f, [key]: e.target.value })} {...rest} /></div>
  }
  const foot = (label = '保存', onClick?: () => void, disabled = false, extra?: ReactNode) => (
    <div className="sheet-actions">
      <Button ghost onClick={close}>取消</Button>
      {extra}
      <Button type="primary" loading={busy} disabled={disabled} onClick={onClick}>{label}</Button>
    </div>
  )

  let body: ReactNode = null
  if (kind === 'search') {
    const q = String(f.q || '').trim()
    const hidden = new Set((data.diaries || []).filter((x: any) => x.private && data.setting?.lockOn && !unlocked).map((x: any) => x.id))
    const D = q ? data.diaries.filter((x: any) => !hidden.has(x.id) && ((x.text || '') + ' ' + (x.title || '')).includes(q)).slice(0, 6) : []
    const A = q ? data.albums.filter((x: any) => x.name.includes(q)).slice(0, 4) : []
    const W = q ? data.wishes.filter((x: any) => x.text.includes(q)).slice(0, 6) : []
    const M = q ? data.messages.filter((x: any) => x.text.includes(q)).slice(0, 6) : []
    const N = q ? data.moments.filter((x: any) => (x.name || '').includes(q)).slice(0, 6) : []
    const P = q ? data.checkins.filter((x: any) => (x.name || '').includes(q)).slice(0, 6) : []
    const C = q ? data.comments.filter((x: any) => !hidden.has(x.diary) && (x.text || '').includes(q)).slice(0, 6) : []
    const total = D.length + A.length + W.length + M.length + N.length + P.length + C.length
    body = <>
      <input className="input" data-autofocus placeholder="搜日常 / 相册 / 清单 / 祝福 / 日子…" value={f.q || ''} onChange={(e) => setF({ ...f, q: e.target.value })} />
      {q && <div className="result-list">
        {D.map((x: any) => <button className="result-btn" key={x.id} onClick={() => { close(); go('diary') }}><span className="row-icon"><Icon name="book" size={15} /></span><span className="grow"><b>{x.title || x.text.slice(0, 18)}</b><small>日常 · {fmtDT(x.created)}</small></span></button>)}
        {A.map((x: any) => <button className="result-btn" key={x.id} onClick={() => { close(); go('album') }}><span className="row-icon"><Icon name="image" size={15} /></span><span className="grow"><b>{x.name}</b><small>相册 · {(x.photos || []).length} 张</small></span></button>)}
        {W.map((x: any) => <button className="result-btn" key={x.id} onClick={() => { close(); go('promise') }}><span className="row-icon"><Icon name="list" size={15} /></span><span className="grow"><b>{x.text}</b><small>清单</small></span></button>)}
        {M.map((x: any) => <button className="result-btn" key={x.id} onClick={() => { close(); go('message') }}><span className="row-icon"><Icon name="message" size={15} /></span><span className="grow"><b>{x.text.slice(0, 30)}</b><small>留言</small></span></button>)}
        {N.map((x: any) => <button className="result-btn" key={x.id} onClick={() => { close(); go('countdown') }}><span className="row-icon"><Icon name="calendar" size={15} /></span><span className="grow"><b>{x.name}</b><small>日子</small></span></button>)}
        {P.map((x: any) => <button className="result-btn" key={x.id} onClick={() => { close(); go('checkin') }}><span className="row-icon"><Icon name="check-circle" size={15} /></span><span className="grow"><b>{x.name}</b><small>打卡计划</small></span></button>)}
        {C.map((x: any) => <button className="result-btn" key={x.id} onClick={() => { close(); go('diary') }}><span className="row-icon"><Icon name="message" size={15} /></span><span className="grow"><b>{x.text.slice(0, 30)}</b><small>评论</small></span></button>)}
        {!total && <div className="pa-empty">没搜到「{q}」相关内容</div>}
      </div>}
    </>
  } else if (kind === 'notice') {
    const list = buildNotices(data, me)
    body = <>
      {list.map((n: any) => <button className="notice-item" key={n.id} onClick={() => { close(); go(n.go) }}><span className="row-icon"><Icon name="bell" size={15} /></span><span className="grow"><b>{n.t}</b>{n.s && <small>{n.s}</small>}</span></button>)}
      {!list.length && <div className="pa-empty">今天没有特别的事，去写点日常吧。</div>}
      {!!list.length && <div className="sheet-actions"><Button ghost onClick={() => { clearNotices(list); reload(); close() }}>清除这些消息</Button></div>}
    </>
  } else if (kind === 'allFeatures') {
    const tiles = resolveTiles(data.setting?.tiles)
    body = <>
      <div className="feature-grid">
        {tiles.map((t: any) => <button key={t.k} className="feature-btn" onClick={() => { close(); t.url ? window.open(t.url, '_blank', 'noopener') : go(t.k) }}><span className="row-icon"><Icon name={t.k === 'diary' ? 'book' : t.k === 'album' ? 'image' : t.k === 'promise' ? 'list' : t.k === 'checkin' ? 'check-circle' : t.k === 'message' ? 'message' : t.k === 'countdown' ? 'calendar' : t.k === 'games' ? 'gamepad' : t.k === 'footprint' ? 'map' : t.k === 'about' ? 'info' : 'tool'} size={17} /></span><span><b>{t.t}</b><small>{t.s}</small></span></button>)}
      </div>
      <div className="sheet-actions"><Button ghost onClick={() => { close(); go('design') }}>管理快捷入口</Button></div>
    </>
  } else if (kind === 'days') {
    body = <div className="pa-empty"><div className="progress-big">{data.setting ? daysSince(data.setting.startDate) : 0}<small>天</small></div><p>起始日 {dayStr(data.setting?.startDate) || '未设置'}，可在「关于我们」修改。</p></div>
  } else if (kind === 'lockIn') {
    body = <>
      <div className="field"><label>解锁口令</label><input className="input" type="password" data-autofocus value={f.pw || ''} onChange={(e) => setF({ ...f, pw: e.target.value })} /></div>
      {f.msg && <div className="login-err">{f.msg}</div>}
      {foot('解锁', async () => {
        setBusy(true)
        try {
          const salt = data.setting?.lockSalt
          const h = salt ? await hashPwd((f.pw || '').trim(), salt) : await sha256((f.pw || '').trim())
          if (h === data.setting?.lockHash) { SS.set('lk', '1'); setUnlocked(true); close() }
          else setF((x: any) => ({ ...x, msg: '口令不对，再试试' }))
        } catch (e: any) { setF((x: any) => ({ ...x, msg: String(e?.message || e) })) }
        setBusy(false)
      })}
    </>
  } else if (kind === 'lockSet') {
    body = <>
      <div className="field"><label>新口令（至少 4 位）</label><input className="input" type="password" data-autofocus value={f.p1 || ''} onChange={(e) => setF({ ...f, p1: e.target.value })} /></div>
      <div className="field"><label>再输一次</label><input className="input" type="password" value={f.p2 || ''} onChange={(e) => setF({ ...f, p2: e.target.value })} /></div>
      {data.setting?.lockHash && <label className="checkline"><input type="checkbox" checked={!!f.on} onChange={(e) => setF({ ...f, on: e.target.checked })} />启用私密口令锁</label>}
      <div className="dropzone-note">口令锁使用浏览器 WebCrypto，需要 https 或 localhost；纯 http 局域网无法设置/解锁。</div>
      {foot(data.setting?.lockHash ? '保存设置' : '设置', () => save(async () => {
        const st = data.setting || {}
        if (f.p1 && f.p1.trim().length < 4) throw new Error('口令至少 4 位')
        if (f.p1 && f.p1 !== f.p2) throw new Error('两次口令不一致，请重输')
        const patch: any = { lockOn: f.p1 ? true : !!f.on }
        if (f.p1) { const salt = st.lockSalt || newSalt(); patch.lockSalt = salt; patch.lockHash = await hashPwd(f.p1.trim(), salt) }
        await saveSettings(patch)
      }))}
    </>
  } else if (kind === 'appearance') {
    body = <>
      <div className="chips">
        {([['light', '浅色'], ['dark', '深色'], ['auto', '跟随系统']] as const).map(([v, t]) => <button key={v} className={'chip' + (mode === v ? ' is-active' : '')} onClick={() => { setMode(v); close() }}>{mode === v ? '✓ ' : ''}{t}</button>)}
      </div>
      <p className="dropzone-note">右上角的按钮也能随时快速切到浅色或深色。</p>
    </>
  } else if (kind === 'diary' || kind === 'diary-edit') {
    const editing = kind === 'diary-edit'
    const ok = !!(f.text || '').trim()
    body = <>
      {input('title', '标题（可留空）')}
      <div className="field"><label>今天发生了什么</label><textarea className="textarea" data-autofocus value={f.text || ''} onChange={(e) => setF({ ...f, text: e.target.value })} placeholder="值得记住的事…" /></div>
      <div className="chips">{MOODS.map((m) => <button key={m} className={'chip' + (f.mood === m ? ' is-active' : '')} onClick={() => setF({ ...f, mood: m })}><Icon name="heart" size={12} /> {MOOD_CN[m]}</button>)}</div>
      <label className="checkline"><input type="checkbox" checked={!!f.private} onChange={(e) => setF({ ...f, private: e.target.checked })} /><Icon name="lock" size={14} /> 私密（需口令解锁）</label>
      <label className="btn sm ghost" style={{ marginTop: 10 }}><Icon name="camera" size={14} /> {editing && rec?.photo ? '换图' : '附图'}<input type="file" accept="image/*" style={{ display: 'none' }} onChange={async (e) => {
        const f0 = e.target.files?.[0]; if (!f0) return
        const ex = await readExif(f0); const c = await compressImg(f0); setF((x: any) => ({ ...x, photo: c, photoEx: ex }))
      }} /></label>
      {f.photo && <div className="dropzone-note">已选：{f.photo.name}</div>}
      {foot(editing ? '保存' : '发布', () => {
        if (!ok) return
        save(async () => {
          const fd: any = { text: f.text.trim(), mood: f.mood, title: f.title || '', private: !!f.private }
          if (editing) {
            if (f.photo) fd.photo = f.photo
            if (f.photoEx) fd.exif = JSON.stringify(f.photoEx)
            await pb.collection('diaries').update(rec.id, fd)
          } else {
            fd.member = pb.authStore.record?.id
            if (f.photo) fd.photo = f.photo
            if (f.photoEx) fd.exif = JSON.stringify(f.photoEx)
            await pb.collection('diaries').create(fd)
          }
        })
      }, !ok, editing ? <Button danger block onClick={() => del('diaries', rec.id, '日常')}>删除这篇</Button> : undefined)}
    </>
  } else if (kind === 'album' || kind === 'album-edit') {
    const editing = kind === 'album-edit'
    body = <>
      {input('name', '相册名', { auto: true, placeholder: '比如：第一次旅行' })}
      <div className="field"><label>备注（可选）</label><textarea className="textarea" value={f.note || ''} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="写两句此刻的心情…" /></div>
      {!editing && <>
        <label className="dropzone" style={{ minHeight: 110 }}><Icon name="camera" size={24} /><span>选择照片（可多选）</span><input type="file" accept="image/*" multiple onChange={(e) => setF({ ...f, files: [...(e.target.files || [])] })} /></label>
        <div className="dropzone-note">{f.files?.length ? `已选 ${f.files.length} 张` : '也可以建好后再加图'}</div>
      </>}
      {editing && <div className="field"><label>选一张做封面</label><div className="chips">{(rec.photos || []).map((p: string) => <button key={p} className={'chip' + (f.cover === p ? ' is-active' : '')} onClick={() => setF({ ...f, cover: p })}><img src={pb.files.getURL(rec, p, { thumb: '120x120' })} alt="" style={{ width: 34, height: 34, objectFit: 'cover', borderRadius: 8 }} /></button>)}</div></div>}
      {foot(editing ? '保存' : '创建', () => {
        if (!(f.name || '').trim()) return
        save(async () => {
          if (editing) { await pb.collection('albums').update(rec.id, { name: f.name.trim(), note: f.note || '', cover: f.cover || rec.cover }); return }
          const fd: any = { name: f.name.trim() }
          if (pb.authStore.record) fd.member = pb.authStore.record.id
          if ((f.note || '').trim()) fd.note = f.note.trim()
          const picks = (f.files || []).slice(0, MAX_ALBUM_PHOTOS)
          if (picks.length) {
            const exInfo: any = {}, up: File[] = []
            for (const x of picks) { const r = await readExif(x); if (r) exInfo[x.name] = r; up.push(await compressImg(x)) }
            fd.photos = up; fd.cover = up[0]
            const newRec = await pb.collection('albums').create(fd)
            if (Object.keys(exInfo).length) {
              const ex: any = {}
              up.forEach((x, i) => { const stored = newRec.photos?.[i]; if (stored && exInfo[x.name]) ex[stored] = exInfo[x.name] })
              if (Object.keys(ex).length) await pb.collection('albums').update(newRec.id, { exifs: JSON.stringify(ex) }).catch(() => {})
            }
          } else await pb.collection('albums').create(fd)
        })
      }, !(f.name || '').trim(), editing ? <Button danger block onClick={() => del('albums', rec.id, '相册（照片一起删）')}>删除整本</Button> : undefined)}
    </>
  } else if (kind === 'wish' || kind === 'wish-edit') {
    const editing = kind === 'wish-edit'
    body = <>
      {input('text', '想一起做的事', { auto: true, placeholder: '比如：去看一次海边日出' })}
      {foot(editing ? '保存' : '加入清单', () => { if (!(f.text || '').trim()) return; save(async () => editing ? pb.collection('wishes').update(rec.id, { text: f.text.trim() }) : pb.collection('wishes').create({ text: f.text.trim(), done: false })) }, !(f.text || '').trim(), editing ? <Button danger block onClick={() => del('wishes', rec.id, '约定')}>删 除</Button> : undefined)}
    </>
  } else if (kind === 'moment' || kind === 'moment-edit') {
    const editing = kind === 'moment-edit'
    const can = !!(f.name || '').trim() && (f.lunar ? !!(f.lm && f.ld) : !!f.day)
    body = <>
      {input('name', '日子名称', { auto: true, placeholder: '比如：女孩的生日' })}
      <div className="chips">
        <button className={'chip' + (!f.lunar ? ' is-active' : '')} onClick={() => setF({ ...f, lunar: false })}>阳历日期</button>
        <button className={'chip' + (f.lunar ? ' is-active' : '')} onClick={() => setF({ ...f, lunar: true })}>农历日期</button>
      </div>
      {!f.lunar ? <div className="field"><label>日期</label><input className="input" type="date" value={f.day || ''} onChange={(e) => setF({ ...f, day: e.target.value })} /></div> : <div className="field"><label>农历月 / 日</label><div className="chips"><input className="input" type="number" min={1} max={12} placeholder="月" style={{ width: 80 }} value={f.lm || ''} onChange={(e) => setF({ ...f, lm: e.target.value })} /><input className="input" type="number" min={1} max={30} placeholder="日" style={{ width: 80 }} value={f.ld || ''} onChange={(e) => setF({ ...f, ld: e.target.value })} /></div></div>}
      <div className="chips"><button className={'chip' + (f.yearly !== false ? ' is-active' : '')} onClick={() => setF({ ...f, yearly: true })}>每年重复</button><button className={'chip' + (f.yearly === false ? ' is-active' : '')} onClick={() => setF({ ...f, yearly: false })}>仅一次</button></div>
      {editing && <>{input('emoji', '图标（一个 emoji）')}{input('note', '备注（可留空）')}</>}
      {foot(editing ? '保存' : '添加', () => {
        if (!can) return
        save(async () => {
          if (editing) {
            await pb.collection('moments').update(rec.id, f.lunar
              ? { name: f.name.trim(), emoji: f.emoji || '💗', note: f.note || '', lunar: true, lunarMD: `${Number(f.lm)}-${Number(f.ld)}`, yearly: f.yearly !== false }
              : { name: f.name.trim(), emoji: f.emoji || '💗', note: f.note || '', day: f.day, lunar: false, yearly: f.yearly !== false })
          } else {
            await pb.collection('moments').create(f.lunar
              ? { name: f.name.trim(), lunar: true, lunarMD: `${Number(f.lm)}-${Number(f.ld)}`, day: today(), yearly: f.yearly !== false }
              : { name: f.name.trim(), day: f.day, yearly: f.yearly !== false })
          }
        })
      }, !can, editing ? <Button danger block onClick={() => del('moments', rec.id, '日子')}>删 除</Button> : undefined)}
    </>
  } else if (kind === 'message') {
    body = <>
      <div className="field"><label>想对 TA 说</label><textarea className="textarea" data-autofocus value={f.text || ''} onChange={(e) => setF({ ...f, text: e.target.value })} placeholder="今天也要好好吃饭，慢慢回家…" /></div>
      {foot('送出', () => { if (!(f.text || '').trim()) return; save(() => pb.collection('messages').create({ text: f.text.trim(), mood: me?.nickName || me?.username || '祝福', member: pb.authStore.record?.id })) }, !(f.text || '').trim())}
    </>
  } else if (kind === 'checkin') {
    body = <>
      {input('emoji', '图标（一个 emoji）', { auto: true, placeholder: '如 🌙' })}
      {input('name', '计划名', { placeholder: '如：早睡打卡' })}
      {foot('创建', () => { if (!(f.name || '').trim()) return; save(() => pb.collection('checkins').create({ name: f.name.trim(), emoji: f.emoji || '📌' })) }, !(f.name || '').trim())}
    </>
  } else if (kind === 'checkin-more') {
    const recs = (data.ckrecords || []).filter((r: any) => r.plan === rec.id)
    const nameOf = (who: string) => data.members.find((m: any) => m.id === who)?.nickName || who || '—'
    const days: any[] = []
    for (let i = 0; i < 30; i++) { const d = new Date(); d.setDate(d.getDate() - i); const z = (n: number) => String(n).padStart(2, '0'); const k = `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; days.push({ k, who: recs.filter((r: any) => r.day === k).map((r: any) => r.who) }) }
    const backfill = () => {
      const d = new Date(); d.setDate(d.getDate() - 1)
      const z = (n: number) => String(n).padStart(2, '0')
      const day = `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`
      if (recs.some((r: any) => r.day === day && (r.who === me?.id || r.who === me?.nickName || r.who === me?.username))) { showToast('昨天已经打过卡了'); return }
      save(() => pb.collection('ckrecords').create({ plan: rec.id, who: me?.id || me?.nickName || me?.username, day }))
    }
    body = <>
      <div className="dropzone-note">{rec.emoji} {rec.name} · 最近 30 天</div>
      <div className="result-list">{days.map((x) => <div className="result-btn" key={x.k} style={{ cursor: 'default' }}><span className="grow"><b>{x.k}{x.k === today() ? ' · 今天' : ''}</b></span>{x.who.length ? <Tag>{x.who.map(nameOf).join(' / ')}</Tag> : <span className="mut">—</span>}</div>)}</div>
      <div className="sheet-actions"><Button ghost loading={busy} onClick={backfill}>补昨天</Button><Button danger onClick={() => del('checkins', rec.id, '打卡计划（记录一起删）')}>删除计划</Button></div>
    </>
  } else if (kind === 'msg-del') {
    body = <><p className="pa-empty">{rec.text}</p><div className="sheet-actions"><Button danger block loading={busy} onClick={() => del('messages', rec.id, '祝福')}>删 除</Button></div></>
  } else if (kind === 'sitename') {
    body = <>{input('siteName', '站点名称', { auto: true, placeholder: '情侣小站' })}{foot('保存', () => save(async () => { await saveSettings({ siteName: f.siteName || '情侣小站' }) }))}</>
  } else if (kind === 'about') {
    body = <>
      {input('names', '两人称呼', { auto: true, placeholder: '比如：阿海 & 小满' })}
      {input('boyName', '男孩昵称')}
      {input('girlName', '女孩昵称')}
      {input('quote', '一句话签名')}
      <div className="field"><label>在一起的日子</label><input className="input" type="date" value={f.startDate || ''} onChange={(e) => setF({ ...f, startDate: e.target.value })} /></div>
      <div className="field"><label>我们的故事</label><textarea className="textarea" value={f.story || ''} onChange={(e) => setF({ ...f, story: e.target.value })} /></div>
      {foot('保存', () => {
        const body: any = { ...f }
        if (!/^\d{4}-\d{2}-\d{2}$/.test(body.startDate || '')) body.startDate = dayStr(data.setting?.startDate || '')
        if (!body.startDate) { showToast('请先选择在一起的日子'); return }
        save(async () => { await saveSettings(body) })
      })}
    </>
  } else if (kind === 'profile') {
    body = <>
      <div className="rail-profile" style={{ padding: 0, marginBottom: 12 }}>
        <Avatar rec={pb.authStore.record} size={58} fallback="heart" />
        <div className="grow"><b>我的头像</b><small>选择一张喜欢的图片</small></div>
        <label className="btn sm ghost">{f.avBusy ? '上传中…' : f.avDone ? '✓ 已更新' : '选择图片'}<input type="file" accept="image/jpeg,image/png,image/webp" style={{ display: 'none' }} onChange={async (e) => {
          const fl = [...(e.target.files || [])]; if (!fl.length) return
          fl[0] = await compressImg(fl[0]); setF({ ...f, avBusy: true })
          try { const r = await pb.collection('members').update(pb.authStore.record!.id, { avatar: fl[0] }); try { pb.authStore.save(pb.authStore.token, r) } catch {} ; setF({ ...f, avBusy: false, avDone: true }); reload() }
          catch (err: any) { setF({ ...f, avBusy: false }); showToast('头像没传上：' + String(err?.message || err).slice(0, 40)) }
        }} /></label>
      </div>
      {input('nickName', '昵称', { auto: true })}
      <div className="field"><label>修改密令（不改可留空）</label><input className="input" type="password" placeholder="当前密令" value={f.pw0 || ''} onChange={(e) => setF({ ...f, pw0: e.target.value })} /><input className="input" type="password" placeholder="新密令（至少 8 位）" style={{ marginTop: 7 }} value={f.p1 || ''} onChange={(e) => setF({ ...f, p1: e.target.value })} /><input className="input" type="password" placeholder="再输一次新密令" style={{ marginTop: 7 }} value={f.p2 || ''} onChange={(e) => setF({ ...f, p2: e.target.value })} /></div>
      {foot('保存', () => {
        const b: any = { nickName: f.nickName }
        if ((f.p1 || '').length) {
          if (f.p1.length < 8) { showToast('新密令至少 8 位'); return }
          if (!(f.pw0 || '').length) { showToast('改密令要先输当前密令'); return }
          if (f.p1 !== f.p2) { showToast('两次密令不一样，检查一下'); return }
          b.oldPassword = f.pw0; b.password = f.p1; b.passwordConfirm = f.p2
        }
        save(async () => { const r = await pb.collection('members').update(pb.authStore.record!.id, b); try { if (b.password) pb.authStore.save(pb.authStore.token, r) } catch {} ; if (b.password) showToast('密令已更新') })
      })}
    </>
  } else if (kind === 'comments') {
    const list = commentsFor(data, rec.id)
    body = <>
      <div className="comment-list">
        {list.map((c: any) => <div className="comment-item" key={c.id}><Avatar rec={c.expand?.member} size={28} fallback="message" /><div className="grow"><b>{c.expand?.member?.nickName || '旅人'}</b><p>{c.text}</p><small>{fmtDT(c.created)}</small></div></div>)}
        {!list.length && <div className="pa-empty">还没有评论，说点悄悄话。</div>}
      </div>
      <div className="field"><label>写评论</label><input className="input" data-autofocus value={f.text || ''} onChange={(e) => setF({ ...f, text: e.target.value })} placeholder="回复 TA…" onKeyDown={(e) => { if (e.key === 'Enter') { const text = String(f.text || '').trim(); if (text) save(() => pb.collection('comments').create({ diary: rec.id, member: pb.authStore.record?.id, text })) } }} /></div>
      <div className="sheet-actions"><Button ghost onClick={close}>关闭</Button><Button type="primary" disabled={!(f.text || '').trim()} loading={busy} onClick={() => { const text = String(f.text || '').trim(); if (text) save(() => pb.collection('comments').create({ diary: rec.id, member: pb.authStore.record?.id, text })) }}>发送</Button></div>
    </>
  }

  return <Sheet kind={kind} onClose={close}>{body}</Sheet>
}
