import { useEffect, useRef, useState } from 'react'
import { pb, quiet, saveSettings, showToast } from '../core'
import { APP_VER, dayStr, nextOccur, timeAgo, today } from '../shared'
import { nextOccurLunar } from '../utils'
import { Icon } from './PlanAIcon'
import { Avatar, Button, Card, Empty, Progress, SectionHead } from './ui'
import { checkinRecordFor, checkinStreak, checkinToday, homeStats, mine, momentLabel, upcomingMoments } from './selectors'

export function WishesPage({ data, reload, setModal, edit }: any) {
  const [filter, setFilter] = useState('all')
  const [busy, setBusy] = useState('')
  const wishes = data.wishes || []
  const done = wishes.filter((w: any) => w.done).length
  const pct = wishes.length ? Math.round(done / wishes.length * 100) : 0
  const list = wishes.filter((w: any) => filter === 'all' ? true : filter === 'done' ? w.done : !w.done)
  const toggle = async (w: any) => {
    if (busy) return
    setBusy(w.id)
    try { const d = !w.done; await pb.collection('wishes').update(w.id, { done: d, doneDate: d ? today() : '' }); await reload() } catch (e) { quiet(e) } finally { setBusy('') }
  }
  return (
    <>
      <div className="screen-head"><p className="screen-sub">想一起做的事，一件一件完成。</p><Button type="primary" size="small" onClick={() => setModal('wish')}><Icon name="plus" size={14} /> 添加约定</Button></div>
      <Card className="progress-card">
        <div className="progress-top"><div><span className="progress-big">{done}<small>/ {wishes.length} 件</small></span><p className="rail-note" style={{ margin: '6px 0 0' }}>{wishes.length - done} 件想一起做</p></div><span className="mood"><i className="mood-dot mood-love" />一起完成</span></div>
        <Progress value={pct} className="progress-spacer" />
      </Card>
      <div className="chips wish-filter">
        {[['all', '全部'], ['todo', '未完成'], ['done', '已完成']].map(([k, t]) => <button key={k} className={'chip' + (filter === k ? ' is-active' : '')} onClick={() => setFilter(k)}>{t}</button>)}
      </div>
      <ul className="wish-list stagger">
        {list.map((w: any, i: number) => (
          <li className={'wish-item' + (w.done ? ' is-done' : '')} key={w.id} style={{ '--i': i } as any}>
            <button type="button" className={'check' + (w.done ? ' is-done' : '')} aria-pressed={!!w.done} aria-label={`切换完成：${w.text}`} disabled={busy === w.id} onClick={() => toggle(w)}>{w.done && <Icon name="check" size={15} />}</button>
            <span className="wish-copy"><b>{w.text}</b><small>{w.done ? (w.doneDate ? dayStr(w.doneDate) : '已完成') : '想一起做'}</small></span>
            <button type="button" className="icon-btn" aria-label="编辑" onClick={() => edit('wish-edit', w)}><Icon name="more" size={17} /></button>
          </li>
        ))}
        {!list.length && <Empty>{wishes.length ? '这个筛选下没有约定。' : '还没有约定，写下第一件想一起做的事。'}</Empty>}
      </ul>
    </>
  )
}

export function CheckinPage({ data, reload, me, setModal, edit }: any) {
  const state = checkinToday(data, me)
  const [busy, setBusy] = useState('')
  const mark = async (planId: string, day: string, remove = false) => {
    if (busy) return
    setBusy(planId)
    try {
      if (remove) { const r = checkinRecordFor(data, me, planId, day); if (r) await pb.collection('ckrecords').delete(r.id) }
      else await pb.collection('ckrecords').create({ plan: planId, who: me?.id || me?.nickName || me?.username, day })
      await reload()
    } catch (e) { quiet(e) } finally { setBusy('') }
  }
  const days = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - i))
    const z = (n: number) => String(n).padStart(2, '0'); const key = `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`
    const done = (data.ckrecords || []).some((r: any) => mine(r.who, me) && r.day === key)
    return { key, label: '日一二三四五六'[d.getDay()], day: `${d.getMonth() + 1}.${d.getDate()}`, done, today: key === today() }
  })
  return (
    <>
      <div className="screen-head"><p className="screen-sub">每天一点点，也算数。</p><Button type="primary" size="small" onClick={() => setModal('checkin')}><Icon name="plus" size={14} /> 新计划</Button></div>
      <Card className="progress-card">
        <div className="progress-top"><div><span className="progress-big">{state.count}<small>/ {state.total} 项</small></span><p className="rail-note" style={{ margin: '6px 0 0' }}>今天 · {state.day}</p></div><span className="mood"><i className="mood-dot mood-calm" />连续 {checkinStreak(data, me)} 天</span></div>
        <Progress value={state.pct} className="progress-spacer" />
      </Card>
      <div className="checkin-list stagger">
        {(data.checkins || []).map((c: any, i: number) => {
          const rec = checkinRecordFor(data, me, c.id)
          return (
            <div className={'checkin-item' + (rec ? ' is-done' : '')} key={c.id} style={{ '--i': i } as any}>
              <span className="checkin-copy"><b>{c.emoji || '📌'} {c.name}</b><small>{rec ? '今天已完成' : '还没完成'}</small></span>
              <button type="button" className={'check' + (rec ? ' is-done' : '')} disabled={busy === c.id} aria-pressed={!!rec} aria-label={`切换完成：${c.name}`} onClick={() => mark(c.id, today(), !!rec)}>{rec && <Icon name="check" size={15} />}</button>
              <button type="button" className="icon-btn" aria-label="历史" onClick={() => edit('checkin-more', c)}><Icon name="more" size={17} /></button>
            </div>
          )
        })}
        {!state.total && <Empty>还没有打卡计划。</Empty>}
      </div>
      <Card style={{ marginTop: 12 }}>
        <SectionHead title="这一周" meta={`${days.filter((d) => d.done).length} 天完成`} />
        <div className="week" aria-label="最近七天打卡">{days.map((d) => <span className={'day-cell' + (d.today ? ' is-today' : '')} key={d.key}><span className={'day-dot' + (d.done ? ' is-done' : '')}>{d.label}</span>{d.day}</span>)}</div>
        <div className="checkin-note"><Icon name="check-circle" size={14} /> 忘记打卡可以补昨天，记录会保留在历史里。</div>
      </Card>
    </>
  )
}

export function MomentsPage({ data, setModal, edit }: any) {
  const [filter, setFilter] = useState('all')
  const upcoming = upcomingMoments(data)
  const next = upcoming[0]
  const rows = (data.moments || []).map((m: any) => {
    let n = NaN
    try { n = m.lunar && m.lunarMD ? nextOccurLunar(m.lunarMD, m.yearly) : nextOccur(m.day, m.yearly) } catch { n = NaN }
    return { m, n }
  }).filter(({ n }: any) => {
    if (filter === 'soon') return Number.isFinite(n) && n >= 0 && n <= 30
    if (filter === 'past') return Number.isFinite(n) && n < 0
    return true
  }).sort((a: any, b: any) => (a.n ?? 9999) - (b.n ?? 9999))
  return (
    <>
      <div className="screen-head"><p className="screen-sub">重要的日子，提前一点准备。</p><Button type="primary" size="small" onClick={() => setModal('moment')}><Icon name="plus" size={14} /> 新增纪念日</Button></div>
      <div className="anniv-hero">
        <div className="anniv-hero-main"><p className="eyebrow">下一个纪念日</p><div className="dayline"><span className="daynum">{next ? next.n : '—'}</span><span className="dayunit">{next ? '天' : ''}</span></div><p className="hero-date">{next ? `${next.m.name} · ${momentLabel(next.m)}` : '还没有纪念日'}</p></div>
        <div className="anniv-hero-side"><span className="mood"><i className="mood-dot mood-calm" />{next?.m?.yearly === false ? '仅一次' : '每年重复'}</span><p className="quote">“{data.setting?.quote || '慢慢过，好好记。'}”</p></div>
      </div>
      <SectionHead title="所有日子" meta={`${(data.moments || []).length} 个纪念日`} />
      <div className="chips">{[['all', '全部'], ['soon', '30 天内'], ['past', '已过去']].map(([k, t]) => <button key={k} className={'chip' + (filter === k ? ' is-active' : '')} onClick={() => setFilter(k)}>{t}</button>)}</div>
      <div className="anniv-list stagger">
        {rows.map(({ m, n }: any, i: number) => {
          const valid = Number.isFinite(n)
          const lunarMd = m.lunar && m.lunarMD ? String(m.lunarMD).split('-') : null
          const solar = dayStr(m.day).split('-')
          const dayNum = lunarMd ? lunarMd[1] : solar[2]
          return (
            <div className="li anniv-item" key={m.id} style={{ '--i': i } as any}>
              <span className="event-date"><b>{dayNum ? Number(dayNum) : '—'}</b><small>{lunarMd ? '农历' : (solar[1] ? `${Number(solar[1])}月` : '日期')}</small></span>
              <span className="grow"><b>{m.name}</b><div className="mut">{momentLabel(m)}{m.yearly ? ' · 每年' : ' · 仅一次'}{m.note ? ` · ${m.note}` : ''}</div></span>
              <span className="anniv-days" style={valid && n < 0 ? { color: 'var(--text-3)' } : undefined}>{valid ? (n === 0 ? '就是今天' : n > 0 ? `还有 ${n} 天` : `${Math.abs(n)} 天前`) : '日期无效'}</span>
              <button type="button" className="icon-btn" aria-label="编辑" onClick={() => edit('moment-edit', m)}><Icon name="more" size={17} /></button>
            </div>
          )
        })}
        {!rows.length && <Empty>把重要的日子钉在这里。</Empty>}
      </div>
      <Card style={{ marginTop: 12 }}><div className="checkin-note" style={{ marginTop: 0 }}><Icon name="bell" size={14} /> 纪念日会在提前 7 天、当天各提醒一次。</div></Card>
    </>
  )
}

export function MessagesPage({ data, setModal, edit, myId }: any) {
  const [filter, setFilter] = useState('all')
  const messages = data.messages || []
  const authors = [...new Set(messages.map((m: any) => m.expand?.member?.nickName).filter(Boolean))]
  const list = messages.filter((m: any) => filter === 'all' || m.expand?.member?.nickName === filter)
  const featured = messages[0]
  return (
    <>
      <div className="screen-head"><p className="screen-sub">每天一句，留给对方。</p><Button type="primary" size="small" onClick={() => setModal('message')}><Icon name="message" size={14} /> 写留言</Button></div>
      {featured && <Card className="quote-card"><span className="quote-mark">“</span><p className="quote-text">{featured.text}</p><div className="quote-by"><Avatar rec={featured.expand?.member} size={30} fallback="message" /><span className="diary-meta"><b className="diary-name">{featured.expand?.member?.nickName || 'TA'}</b><span className="diary-time">{timeAgo(featured.created)}</span></span><span className="mood"><i className="mood-dot mood-love" />今日一句</span></div></Card>}
      <SectionHead title="留言" meta={`${messages.length} 条`} />
      <div className="chips"><button className={'chip' + (filter === 'all' ? ' is-active' : '')} onClick={() => setFilter('all')}>全部</button>{authors.map((a: any) => <button key={a} className={'chip' + (filter === a ? ' is-active' : '')} onClick={() => setFilter(a)}>{a}</button>)}</div>
      <div className="message-list stagger">
        {list.map((m: any, i: number) => (
          <Card className="message-card" key={m.id} style={{ '--i': i } as any}>
            <div className="diary-top"><Avatar rec={m.expand?.member} size={32} fallback="message" /><span className="diary-meta"><b className="diary-name">{m.expand?.member?.nickName || m.mood || '祝福'}</b><span className="diary-time">{timeAgo(m.created)}</span></span>{m.member === myId && <button type="button" className="icon-btn" aria-label="删除" onClick={() => edit('msg-del', m)}><Icon name="more" size={17} /></button>}</div>
            <p className="message-text">{m.text}</p>
          </Card>
        ))}
        {!list.length && <Empty>还没有留言。</Empty>}
      </div>
    </>
  )
}

const DEF_EAT = ['火锅', '日料', '烧烤', '粤菜', '麻辣烫', '披萨', '饺子', '家常炒菜', '米线', '汉堡', '泰餐', '砂锅粥', '铁板烧', '小面', '轻食沙拉']
const DEF_DO = ['公园散步', '看场电影', '逛博物馆', '去海边', '爬山', '逛书店', '密室逃脱', '游乐园', '咖啡厅发呆', '看展', '骑行绿道', '露营看星星']

function ToolBox({ k, title, ic, list, value, rolling, draft, onSpin, onRemove, onDraft, onAdd }: any) {
  return (
    <Card className="tool-card">
      <div className="tool-head"><span className="row-icon"><Icon name={ic} size={17} /></span><div className="grow"><h2>{title}</h2><p className="mut">从「我的菜单」里随机挑一个</p></div></div>
      <div className="tool-stage"><span className="tool-result">{value || '？'}</span><span className="tool-stage-note">{rolling ? '正在翻菜单…' : '交给小岛决定'}</span></div>
      <Button type="primary" block disabled={rolling || !list.length} onClick={onSpin}>{rolling ? '摇一摇…' : list.length ? '帮我决定' : '先加一项'}</Button>
      <div className="tool-divider"><span>我的菜单 · {list.length} 项</span><span>点 × 可删除</span></div>
      <div className="tool-menu">{list.map((o: string, i: number) => <span className="tool-option" key={o + i}>{o}<button type="button" aria-label={`删除 ${o}`} onClick={() => onRemove(i)}>×</button></span>)}</div>
      <div className="tool-add"><input className="input" value={draft} maxLength={16} placeholder={k === 'eat' ? '加一个想吃的…' : '加一个想玩的…'} onChange={(e) => onDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') onAdd() }} /><Button size="small" onClick={onAdd}>添加</Button></div>
    </Card>
  )
}

export function ToolsPage({ data, reload }: any) {
  const eat = Array.isArray(data.setting?.eatOpts) ? data.setting.eatOpts : DEF_EAT
  const todo = Array.isArray(data.setting?.doOpts) ? data.setting.doOpts : DEF_DO
  const [show, setShow] = useState<any>({})
  const [roll, setRoll] = useState('')
  const [draft, setDraft] = useState<any>({ eat: '', do: '' })
  const [dice, setDice] = useState(4)
  const timers = useRef<any[]>([])
  useEffect(() => () => timers.current.forEach((t) => { clearInterval(t); clearTimeout(t) }), [])
  const opts = (k: string): string[] => k === 'eat' ? eat : todo
  const saveOpts = async (k: string, arr: string[]) => {
    setShow((s: any) => (s[k] && !arr.includes(s[k]) ? { ...s, [k]: '' } : s))
    try { await saveSettings(k === 'eat' ? { eatOpts: arr } : { doOpts: arr }); await reload() } catch (e) { quiet(e) }
  }
  const add = async (k: string) => {
    const v = String(draft[k] || '').trim(); if (!v) return
    if (opts(k).includes(v)) { setDraft({ ...draft, [k]: '' }); return }
    await saveOpts(k, [...opts(k), v]); setDraft({ ...draft, [k]: '' })
  }
  const spin = (k: string) => {
    const list = opts(k); if (!list.length || roll) return
    setRoll(k); let n = 0
    const t = setInterval(() => {
      setShow((s: any) => ({ ...s, [k]: list[Math.floor(Math.random() * list.length)] }))
      if (++n >= 14) { clearInterval(t); setShow((s: any) => ({ ...s, [k]: list[Math.floor(Math.random() * list.length)] })); setRoll('') }
    }, 80)
    timers.current.push(t)
  }
  return (
    <>
      <div className="screen-head"><p className="screen-sub">选择困难的时候，交给小岛。</p></div>
      <div className="tool-grid stagger">
        <ToolBox k="eat" title="今天吃什么" ic="tool" list={eat} value={show.eat} rolling={roll === 'eat'} draft={draft.eat} onSpin={() => spin('eat')} onRemove={(i: number) => saveOpts('eat', eat.filter((_: string, j: number) => j !== i))} onDraft={(v: string) => setDraft({ ...draft, eat: v })} onAdd={() => add('eat')} />
        <ToolBox k="do" title="今天做什么" ic="heart" list={todo} value={show.do} rolling={roll === 'do'} draft={draft.do} onSpin={() => spin('do')} onRemove={(i: number) => saveOpts('do', todo.filter((_: string, j: number) => j !== i))} onDraft={(v: string) => setDraft({ ...draft, do: v })} onAdd={() => add('do')} />
      </div>
      <Card className="tool-dice"><span className="dice-face">{dice}</span><span className="grow"><b>顺手掷个骰子</b><div className="mut">谁去洗碗、谁先选电影，都行。</div></span><Button size="small" onClick={() => setDice(1 + Math.floor(Math.random() * 6))}>掷一次</Button></Card>
    </>
  )
}

export function AboutPage({ data, setModal, go, unlocked }: any) {
  const s = data.setting || {}
  const stats = homeStats(data, !!unlocked)
  const startMeta = s.startDate ? `${dayStr(s.startDate).replace(/-/g, '.')} 至今` : '从今天开始'
  return (
    <>
      <div className="screen-head">
        <p className="screen-sub">一座只属于两个人的小岛。</p>
        <Button size="small" onClick={() => setModal('about')}><Icon name="write" size={14} /> 编辑</Button>
      </div>
      <div className="card about-hero">
        <span className="about-mark" aria-hidden="true"><Icon name="leaf-heart" size={26} /></span>
        <div className="grow"><h2>{s.names || '我们'}</h2><p>{s.siteName || 'LoveSite'} · 两个人的自托管小站</p></div>
        <span className="mood"><i className="mood-dot mood-love" />{APP_VER}</span>
      </div>
      <div className="section-head"><h2>小岛故事</h2><span className="meta">{startMeta}</span></div>
      <Card className="about-story">
        <p className="about-quote">“{s.quote || '慢慢过，好好记。'}”</p>
        <p>{s.story || '我们的故事从这里开始。在「更多 · 关于我们」里写下属于你们的篇章。'}</p>
        <p>数据都放在自己的服务器上，没有广告，也没有别人。慢慢过，好好记。</p>
      </Card>
      <div className="section-head"><h2>一起留下的</h2><span className="meta">截至今天</span></div>
      <div className="about-stats">
        <div className="rail-stat"><b>{stats.days.toLocaleString('zh-CN')}</b><small>天在一起</small></div>
        <div className="rail-stat"><b>{stats.photos}</b><small>张照片</small></div>
        <div className="rail-stat"><b>{stats.diaries}</b><small>篇日常</small></div>
        <div className="rail-stat"><b>{stats.wishesDone}</b><small>个约定</small></div>
      </div>
      <div className="section-head"><h2>开源与许可</h2><span className="meta">MIT / ODbL</span></div>
      <Card className="setting-group">
        <div className="setting-row"><span className="row-icon"><Icon name="info" size={16} /></span><span className="grow"><b>React + Vite</b><small>前端框架</small></span><span className="row-value">MIT</span></div>
        <div className="setting-row"><span className="row-icon"><Icon name="archive" size={16} /></span><span className="grow"><b>PocketBase</b><small>账号、数据与文件</small></span><span className="row-value">MIT</span></div>
        <div className="setting-row"><span className="row-icon"><Icon name="map" size={16} /></span><span className="grow"><b>Leaflet + OpenStreetMap</b><small>地图底图</small></span><span className="row-value">BSD-2 / ODbL</span></div>
        <div className="setting-row"><span className="row-icon"><Icon name="heart" size={16} /></span><span className="grow"><b>Motion / Phosphor Icons</b><small>动效与图标</small></span><span className="row-value">MIT</span></div>
      </Card>
      <div className="about-actions">
        <Button size="small" onClick={() => showToast(`已经是最新版本 ${APP_VER}`)}>检查更新</Button>
        <Button size="small" onClick={() => go('more')}>去设置</Button>
      </div>
    </>
  )
}
