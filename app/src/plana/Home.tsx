import { useMemo, useState } from 'react'
import { pb, quiet } from '../core'
import { daysSince, fmtDT, today } from '../shared'
import { lunarToday } from '../utils'
import { Icon } from './PlanAIcon'
import { Avatar, Card, Empty, SectionHead } from './ui'
import { resolveHomeLayout, visibleIds } from './homeLayout'
import {
  checkinRecordFor, checkinToday, commentsFor, homeStats,
  latestDiary, momentLabel, photoCount, recentPhotos, upcomingMoments,
} from './selectors'

const QUICK_ACTIONS: Record<string, { t: string; s: string; ic: string; kind?: string; route?: string }> = {
  write: { t: '写日常', s: '记录今天', ic: 'write', kind: 'diary' },
  upload: { t: '传照片', s: '留住瞬间', ic: 'camera', kind: 'album' },
  wishes: { t: '记约定', s: '想一起做的事', ic: 'list', route: 'promise' },
  games: { t: '小游戏', s: '双人同乐', ic: 'gamepad', route: 'games' },
  anniversary: { t: '纪念日', s: '重要的日子', ic: 'calendar', route: 'countdown' },
  guestbook: { t: '留言板', s: '说点悄悄话', ic: 'message', route: 'message' },
  tools: { t: '小工具', s: '吃什么·去哪玩', ic: 'tool', route: 'tools' },
  footprint: { t: '足迹', s: '照片里的地方', ic: 'map', route: 'footprint' },
}

function MoodChip({ mood }: { mood: string }) {
  const label: Record<string, string> = { happy: '开心', love: '恋爱中', calm: '平静', miss: '想念', proud: '得意', sad: '难过' }
  return <span className={'mood mood-' + (mood || 'calm')}><i className="mood-dot" />{label[mood] || '记录'}</span>
}

export function Home({ data, me, unlocked, go, setModal, edit, openPhoto, reload }: any) {
  const setting = data.setting || {}
  const layout = resolveHomeLayout(setting.homeLayout, (data.checkins || []).map((c: any) => c.id))
  const check = checkinToday(data, me)
  const soon = upcomingMoments(data)
  const photos = recentPhotos(data, 3)
  const diaries = latestDiary(data, unlocked)
  const stats = homeStats(data, unlocked)
  const [busyTodo, setBusyTodo] = useState('')
  const [pop, setPop] = useState('')
  const todayKey = today()
  const now = new Date()
  const dateText = `${now.getFullYear()} 年 ${now.getMonth() + 1} 月 ${now.getDate()} 日`

  const todayCards = useMemo(() => {
    const byId: Record<string, any> = {
      checkin: { t: '今日打卡', s: check.total ? `${check.count}/${check.total} 项` : '还没有计划', ic: 'check-circle', pct: check.pct, go: 'checkin' },
      anniversary: { t: soon[0] ? soon[0].m.name : '下一个日子', s: soon[0] ? (soon[0].n === 0 ? '就是今天' : `还有 ${soon[0].n} 天`) : '还没有纪念日', ic: 'calendar', go: 'countdown' },
      photos: { t: '最近照片', s: `${photoCount(data)} 张 · ${(data.albums || []).length} 本相册`, ic: 'image', go: 'album' },
      guestbook: { t: '今日留言', s: `${(data.messages || []).length} 条`, ic: 'message', go: 'message' },
      together: { t: '在一起', s: `${stats.days} 天`, ic: 'heart', go: 'about' },
    }
    return visibleIds(layout.today).map((id) => ({ id, ...byId[id] })).filter((x: any) => x.t)
  }, [data, unlocked, me, layout])

  const quick = visibleIds(layout.quick).map((id) => ({ id, ...QUICK_ACTIONS[id] })).filter((x: any) => x.t).slice(0, 8)
  const todoPlans = visibleIds(layout.todo).map((id) => (data.checkins || []).find((c: any) => c.id === id)).filter(Boolean).slice(0, 4)

  const toggleTodo = async (plan: any) => {
    if (busyTodo) return
    setBusyTodo(plan.id)
    try {
      const rec = checkinRecordFor(data, me, plan.id, todayKey)
      if (rec) await pb.collection('ckrecords').delete(rec.id)
      else await pb.collection('ckrecords').create({ plan: plan.id, who: me?.id || me?.nickName || me?.username, day: todayKey })
      await reload()
    } catch (e) { quiet(e) } finally { setBusyTodo('') }
  }

  const like = async (d: any) => {
    try {
      await pb.collection('diaries').update(d.id, { 'likes+': 1 })
      setPop(d.id)
      setTimeout(() => setPop(''), 600)
      await reload()
    } catch (e) { quiet(e) }
  }

  const actQuick = (q: any) => {
    if (q.kind) setModal(q.kind)
    else if (q.route) go(q.route)
  }

  return (
    <div className="home-screen">
      <section className="hero">
        <div className="hero-mark" aria-hidden="true"><Icon name="leaf-heart" size={170} /></div>
        <div className="hero-main">
          <p className="eyebrow">今天，是我们在一起的</p>
          <div className="dayline"><span className="daynum">{setting.startDate ? daysSince(setting.startDate) : '—'}</span><span className="dayunit">天</span></div>
          <div className="hero-date">{dateText} · 农历{lunarToday()}</div>
        </div>
        <div className="hero-side">
          <p className="quote">“{setting.quote || '爱是相伴，此心安处是吾乡'}”</p>
          <p className="hero-note">小岛替我们收着。</p>
        </div>
      </section>

      <div className="home-today-head"><SectionHead title="今天" meta={`${today()}`} /></div>
      {todayCards.length ? (
        <div className="today-strip stagger">
          {todayCards.map((c: any, i: number) => (
            <button type="button" key={c.id} className={'mini-card' + (todayCards.length % 2 === 1 && i === 0 ? ' is-wide' : '')} onClick={() => go(c.go)}>
              <span className="mini-top"><span className="mini-icon"><Icon name={c.ic} size={16} /></span><span className="grow"><b>{c.t}</b><small>{c.s}</small></span><Icon name="chevron" size={13} /></span>
              {typeof c.pct === 'number' && <span className="mini-bar"><i style={{ width: `${c.pct}%` }} /></span>}
            </button>
          ))}
        </div>
      ) : <Empty>首页概览还没有卡片，去「更多 → 小岛设计」打开。</Empty>}

      <div className="section-head">
        <h2>快捷开始</h2>
        <div className="section-actions">
          <button type="button" className="text-btn" onClick={() => setModal('allFeatures')}>全部功能 <Icon name="chevron" size={13} /></button>
        </div>
      </div>
      {quick.length ? (
        <div className="quick-grid stagger">
          {quick.map((q: any, i: number) => (
            <button type="button" className="quick-card" key={q.id} style={{ '--i': i } as any} onClick={() => actQuick(q)}>
              <span className="quick-icon"><Icon name={q.ic} size={18} /></span>
              <b>{q.t}</b><small>{q.s}</small>
            </button>
          ))}
        </div>
      ) : <div className="quick-empty">还没有快捷入口，去「更多 → 小岛设计」打开。</div>}

      <SectionHead title="今日待办" meta={todoPlans.length ? `${todoPlans.filter((p: any) => checkinRecordFor(data, me, p.id)).length}/${todoPlans.length}` : undefined} />
      {todoPlans.length ? (
        <div className="home-todo">
          {todoPlans.map((p: any) => {
            const rec = checkinRecordFor(data, me, p.id)
            return (
              <div className={'checkin-item' + (rec ? ' is-done' : '')} key={p.id}>
                <button type="button" className={'check' + (rec ? ' is-done' : '')} aria-label={rec ? '取消打卡' : '打卡'} disabled={busyTodo === p.id} onClick={() => toggleTodo(p)}>{rec ? <Icon name="check" size={16} /> : null}</button>
                <span className="checkin-copy"><b>{p.name}</b><small>{rec ? '今天已完成' : '还没完成'}</small></span>
                {rec && <span className="mood"><i className="mood-dot mood-happy" />完成</span>}
              </div>
            )
          })}
        </div>
      ) : <Empty>还没有待办，去「小岛设计」把打卡计划打开。</Empty>}

      {!!diaries.length && <>
        <div className="section-head"><h2>最近的日常</h2><button type="button" className="text-btn" onClick={() => go('diary')}>更多 <Icon name="chevron" size={13} /></button></div>
        <div className="diary-grid stagger">
          {diaries.map((d: any, i: number) => {
            const cs = commentsFor(data, d.id)
            return (
              <Card className="diary-card" key={d.id} style={{ '--i': i } as any}>
                <div className="diary-top">
                  <Avatar rec={d.expand?.member} size={34} fallback="heart" />
                  <span className="grow"><b className="diary-name">{d.expand?.member?.nickName || '旅人'}</b><span className="diary-time">{fmtDT(d.created)}</span></span>
                  <MoodChip mood={d.mood} />
                </div>
                <h2 className="diary-title">{d.title || '无题日常'}</h2>
                <p className="diary-excerpt">{d.text}</p>
                {d.photo && <button type="button" className="diary-photo" onClick={() => openPhoto([{ url: pb.files.getURL(d, d.photo), caption: d.title || '日常照片' }], 0)}><img src={pb.files.getURL(d, d.photo, { thumb: '800x800' })} alt="" loading="lazy" /></button>}
                <div className="diary-foot">
                  <button type="button" className={'like-btn' + (pop === d.id ? ' is-liked' : '')} onClick={() => like(d)}><Icon name={pop === d.id ? 'heart-fill' : 'heart'} size={15} /><span>{d.likes || 0}</span></button>
                  <button type="button" className="text-btn" onClick={() => edit('comments', d)}><Icon name="message" size={14} /> {cs.length}</button>
                  <button type="button" className="text-btn" onClick={() => go('diary')}>查看</button>
                </div>
              </Card>
            )
          })}
        </div>
      </>}

      {!!photos.length && <>
        <div className="section-head"><h2>最近的照片</h2><button type="button" className="text-btn" onClick={() => go('album')}>全部 <Icon name="chevron" size={13} /></button></div>
        <div className="photo-strip">
          {photos.map((p: any, i: number) => (
            <button type="button" className="photo-btn" key={p.key} onClick={() => openPhoto(photos, i)}>
              <img src={p.thumb} alt="" loading="lazy" />
              <span className="photo-label">{p.album?.name || '照片'} · {momentLabel({ day: p.album?.created })}</span>
            </button>
          ))}
        </div>
      </>}

      {!data.diaries.length && !data.albums.length && !data.moments.length && !data.wishes.length && (
        <Card className="pa-onboard">
          <SectionHead title="三步点亮小岛" />
          <button className="result-btn" onClick={() => setModal('about')}><span className="row-icon"><Icon name="settings" size={16} /></span><span className="grow"><b>写下名字和开始日期</b><small>首页的天数、昵称都来自这里</small></span><Icon name="chevron" size={14} /></button>
          <button className="result-btn" onClick={() => setModal('album')}><span className="row-icon"><Icon name="image" size={16} /></span><span className="grow"><b>建第一本相册</b><small>照片可以多选，建好还能继续加</small></span><Icon name="chevron" size={14} /></button>
          <button className="result-btn" onClick={() => setModal('diary')}><span className="row-icon"><Icon name="write" size={16} /></span><span className="grow"><b>写第一篇日常</b><small>可上锁，只有你们能看到</small></span><Icon name="chevron" size={14} /></button>
        </Card>
      )}
    </div>
  )
}
