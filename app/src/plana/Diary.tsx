import { useState } from 'react'
import { pb, quiet } from '../core'
import { fmtDT, MOOD_CN } from '../shared'
import { Icon } from './PlanAIcon'
import { Avatar, Button, Card, Empty } from './ui'
import { commentsFor, isPrivateLocked } from './selectors'

const FILTERS = [
  { k: 'all', t: '全部' },
  { k: 'happy', t: '开心', mood: 'happy' },
  { k: 'miss', t: '想念', mood: 'miss' },
  { k: 'private', t: '私密' },
]

export function DiaryPage({ data, reload, unlocked, edit, setModal, openPhoto }: any) {
  const [filter, setFilter] = useState('all')
  const [pop, setPop] = useState('')
  const lockOn = !!data.setting?.lockOn
  const all = data.diaries || []
  const list = (data.diaries || []).filter((d: any) => {
    if (filter === 'all') return true
    if (filter === 'private') return !!d.private
    return d.mood === filter
  })
  const like = async (d: any) => {
    try { await pb.collection('diaries').update(d.id, { 'likes+': 1 }); setPop(d.id); setTimeout(() => setPop(''), 500); await reload() } catch (e) { quiet(e) }
  }
  return (
    <>
      <div className="screen-head">
        <p className="screen-sub">想对 TA 说的话，都写在这里。</p>
        <Button type="primary" size="small" onClick={() => setModal('diary')}><Icon name="write" size={14} /> 写日常</Button>
      </div>
      <div className="chips" role="group" aria-label="筛选日常">
        {FILTERS.map((f) => (
          <button key={f.k} className={'chip' + (filter === f.k ? ' is-active' : '')} onClick={() => setFilter(f.k)}>
            {f.mood && <i className={'mood-dot mood-' + f.mood} />}{f.t}
          </button>
        ))}
        <span className="mut" style={{ marginLeft: 'auto', alignSelf: 'center' }}>共 {all.length} 篇</span>
      </div>
      <div className="diary-list stagger" style={{ marginTop: 12 }}>
        {list.map((d: any, i: number) => {
          const locked = isPrivateLocked(d, data, unlocked)
          const cs = commentsFor(data, d.id)
          if (locked) {
            return (
              <Card className="locked-card" key={d.id} style={{ '--i': i } as any}>
                <div className="locked-head"><span className="lock-badge"><Icon name="lock" size={17} /></span><span className="lock-copy"><b>私密日常</b><small>{fmtDT(d.created)} · 需要口令</small></span></div>
                <p>这是一条上了锁的内容。输入两个人的口令后，才能在本次浏览中查看。</p>
                <Button size="small" onClick={() => edit('lockIn')}><Icon name="lock" size={14} /> 输入口令解锁</Button>
              </Card>
            )
          }
          return (
            <Card className="diary-card" key={d.id} style={{ '--i': i } as any}>
              <div className="diary-top">
                <Avatar rec={d.expand?.member} size={34} fallback="heart" />
                <span className="diary-meta"><b className="diary-name">{d.expand?.member?.nickName || '旅人'}</b><span className="diary-time">{fmtDT(d.created)}</span></span>
                <span className={'mood mood-' + (d.mood || 'calm')}><i className="mood-dot" />{MOOD_CN[d.mood] || '记录'}</span>
                {d.private && !lockOn && <span className="pill"><Icon name="lock" size={12} /> 私密</span>}
                <button type="button" className="icon-btn" aria-label="编辑或删除" onClick={() => edit('diary-edit', d)}><Icon name="more" size={18} /></button>
              </div>
              {d.title && <h2 className="diary-title">{d.title}</h2>}
              <p className="diary-excerpt">{d.text}</p>
              {d.photo && <button type="button" className="diary-photo" onClick={() => openPhoto([{ url: pb.files.getURL(d, d.photo), caption: d.title || '日常照片', file: d.photo }], 0)}><img src={pb.files.getURL(d, d.photo, { thumb: '1000x1000' })} alt="" loading="lazy" /></button>}
              {d.exif && <div className="dropzone-note"><Icon name="camera" size={12} /> {(() => { try { const e = JSON.parse(d.exif); return [e.date, e.cam].filter(Boolean).join(' · ') || '有照片信息' } catch { return '有照片信息' } })()}</div>}
              <div className="diary-foot">
                <button type="button" className={'like-btn' + (pop === d.id ? ' is-liked' : '')} onClick={() => like(d)} aria-label="点赞">
                  <Icon name={pop === d.id ? 'heart-fill' : 'heart'} size={16} /><span>{d.likes || 0}</span>
                </button>
                <button type="button" className="comment-btn" onClick={() => edit('comments', d)} aria-label={`查看 ${cs.length} 条评论`}><Icon name="message" size={15} /><span>{cs.length}</span></button>
              </div>
            </Card>
          )
        })}
        {!list.length && <Empty>{all.length ? '这个筛选下暂时没有日常。' : '还没有日常，点「写日常」写第一篇。'}</Empty>}
      </div>
    </>
  )
}
