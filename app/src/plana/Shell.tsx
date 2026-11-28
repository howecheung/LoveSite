import type { ReactNode } from 'react'
import { Avatar, Progress } from './ui'
import { Icon } from './PlanAIcon'
import { checkinStreak, checkinToday, homeStats, mine, upcomingMoments, visibleDiaries } from './selectors'
import { APP_VER, daysSince } from '../shared'

export const MAIN_ROUTES = ['home', 'diary', 'album', 'more']

export const SCREEN_META: Record<string, { kicker: string; title: string }> = {
  home: { kicker: '今天', title: '我们的小岛' },
  diary: { kicker: '记录', title: '恋爱日常' },
  album: { kicker: '照片', title: '时光相册' },
  'album-view': { kicker: '相册', title: '相册' },
  footprint: { kicker: '地图', title: '足迹地图' },
  promise: { kicker: '约定', title: '爱情清单' },
  checkin: { kicker: '坚持', title: '打卡计划' },
  countdown: { kicker: '日子', title: '纪念日' },
  message: { kicker: '留言', title: '留言板' },
  tools: { kicker: '随机', title: '小工具' },
  games: { kicker: '游戏厅', title: '小游戏' },
  gomoku: { kicker: '游戏厅', title: '五子棋' },
  'gomoku-play': { kicker: '五子棋', title: '五子棋 · 对局' },
  'gomoku-local': { kicker: '五子棋', title: '五子棋 · 同屏' },
  c4: { kicker: '游戏厅', title: '四子棋' },
  'c4-play': { kicker: '四子棋', title: '四子棋 · 对局' },
  fly: { kicker: '游戏厅', title: '情侣飞行棋' },
  'fly-play': { kicker: '飞行棋', title: '飞行棋 · 对局' },
  'fly-local': { kicker: '飞行棋', title: '飞行棋 · 同屏' },
  backup: { kicker: '数据', title: '数据备份' },
  about: { kicker: '关于', title: '关于我们' },
  design: { kicker: '首页', title: '小岛设计' },
  tilemgr: { kicker: '首页', title: '小岛设计' },
  more: { kicker: '设置', title: '更多' },
}

export const NAV_GROUPS = [
  { label: '小岛', items: [
    { k: 'home', t: '首页', ic: 'home' },
    { k: 'diary', t: '恋爱日常', ic: 'book' },
    { k: 'album', t: '时光相册', ic: 'image' },
    { k: 'footprint', t: '足迹地图', ic: 'map' },
  ] },
  { label: '我们', items: [
    { k: 'promise', t: '爱情清单', ic: 'list' },
    { k: 'checkin', t: '打卡计划', ic: 'check-circle' },
    { k: 'more', t: '更多', ic: 'more' },
  ] },
]

const activeKey = (route: string) => ['design', 'tilemgr', 'backup'].includes(route) ? 'more' : route === 'album-view' ? 'album' : ['games', 'gomoku', 'gomoku-play', 'gomoku-local', 'c4', 'c4-play', 'fly', 'fly-play', 'fly-local'].includes(route) ? 'games' : route
const subParent = (route: string) => ['album-view'].includes(route) ? 'album' : (['gomoku', 'gomoku-play', 'gomoku-local', 'c4', 'c4-play', 'fly', 'fly-play', 'fly-local'].includes(route) ? 'games' : 'home')

export function Sidebar({ route, go, setting, me }: any) {
  const active = activeKey(route)
  return (
    <aside className="sidebar" aria-label="主导航">
      <div className="brand">
        <span className="brand-mark" aria-hidden="true"><Icon name="leaf-heart" size={18} /></span>
        <div><b>LoveSite</b></div>
      </div>
      {NAV_GROUPS.map((g) => (
        <div className="nav-group" key={g.label}>
          <div className="nav-label">{g.label}</div>
          {g.items.map((n) => (
            <button key={n.k} type="button" className={'nav-item' + (active === n.k ? ' is-active' : '')} onClick={() => go(n.k)}>
              <Icon name={n.ic} size={17} /> {n.t}
            </button>
          ))}
        </div>
      ))}
      <div className="sidebar-foot">
        <button type="button" className="sidebar-user" onClick={() => go('more')}>
          <Avatar rec={me} size={34} fallback="heart" />
          <span className="grow"><b>{me?.nickName || me?.username || '我'}</b><small>{setting?.startDate ? `在一起第 ${daysSince(setting.startDate).toLocaleString('zh-CN')} 天` : '我们的小岛'}</small></span>
          <Icon name="chevron" size={14} />
        </button>
      </div>
    </aside>
  )
}

export function TopBar({ title, kicker, canBack, onBack, onSearch, onFootprint, onNotices, noticeN }: any) {
  return (
    <header className="topbar">
      {canBack && <button type="button" className="icon-btn topbar-back" aria-label="返回" onClick={onBack}><Icon name="arrow-left" size={19} /></button>}
      <div className="topbar-title">
        {kicker && <span className="topbar-kicker">{kicker}</span>}
        <h1>{title}</h1>
      </div>
      <div className="topbar-actions">
        <button type="button" className="icon-btn" aria-label="搜索" onClick={onSearch}><Icon name="search" size={19} /></button>
        <button type="button" className="icon-btn" aria-label="足迹地图" onClick={onFootprint}><Icon name="map" size={19} /></button>
        <button type="button" className="icon-btn" aria-label="提醒" onClick={onNotices}>
          <Icon name="bell" size={19} />{noticeN > 0 && <i className="dot" />}
        </button>
      </div>
    </header>
  )
}

function RailEvent({ m, n, onClick }: any) {
  const when = new Date()
  when.setDate(when.getDate() + n)
  const extra = m.note || (m.yearly ? '每年' : '')
  return (
    <button type="button" className="rail-event" onClick={onClick}>
      <span className="event-date"><b>{when.getDate()}</b><small>{when.getMonth() + 1}月</small></span>
      <span className="grow"><b>{m.name}</b><small>{n === 0 ? '就是今天' : `还有 ${n} 天`}{extra ? ` · ${extra}` : ''}</small></span>
    </button>
  )
}

const localDay = (value: any) => {
  const d = new Date(value)
  const z = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`
}
const localMonth = (value: any) => {
  const d = new Date(value)
  return `${d.getFullYear()}-${d.getMonth()}`
}

export function Rail({ route, data, me, unlocked, go, onProfile, openModal }: any) {
  const s = data?.setting || {}
  const stats = homeStats(data, unlocked)
  const check = checkinToday(data, me)
  const soon = upcomingMoments(data).slice(0, 2)
  const diaries = visibleDiaries(data, unlocked)
  const photos = stats.photos
  const uid = route === 'design' || route === 'tilemgr' ? 'design' : activeKey(route)
  const pendingCheckins = check.plans.filter((p: any) => !check.done.some((d: any) => d.id === p.id))
  const month = localMonth(new Date())
  const monthDiaries = diaries.filter((d: any) => localMonth(d.created) === month)
  const happy = monthDiaries.filter((d: any) => d.mood === 'happy').length
  const miss = monthDiaries.filter((d: any) => d.mood === 'miss').length
  const privateCount = (data?.diaries || []).filter((d: any) => d.private).length
  const monthAlbums = (data?.albums || []).filter((a: any) => localMonth(a.created) === month)
  const monthPhotos = monthAlbums.reduce((n: number, a: any) => n + (a.photos || []).length, 0)
  const latest = [...(data?.albums || [])].sort((a: any, b: any) => String(b.created).localeCompare(String(a.created)))[0]
  const uploadAgo = latest ? Math.max(0, Math.floor((Date.now() - new Date(latest.created).getTime()) / 86400000)) : null
  const wishTotal = stats.wishesTotal
  const wishPct = wishTotal ? (stats.wishesDone / wishTotal) * 100 : 0
  const myRecords = (data?.ckrecords || []).filter((r: any) => mine(r.who, me))
  const week = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - (6 - i))
    const key = localDay(d)
    return { label: '日一二三四五六'[d.getDay()], done: myRecords.some((r: any) => r.day === key), today: i === 6 }
  })
  const todayMessages = (data?.messages || []).filter((m: any) => localDay(m.created) === localDay(new Date()))
  return (
    <aside className="rail" aria-label="小岛侧栏">
      <button type="button" className="rail-profile" onClick={onProfile}>
        <Avatar rec={me} size={42} fallback="heart" />
        <div><b>{s.names || `${me?.nickName || '我'} & 小满`}</b><small>在一起第 {stats.days.toLocaleString('zh-CN')} 天</small></div>
      </button>

      {uid === 'home' && <>
        <div className="rail-card">
          <h2>今日打卡</h2>
          <div className="progress-top"><span className="rail-big">{check.count}<small>/ {check.total || 0} 项</small></span><span className="mood"><i className="mood-dot mood-calm" />连续 {checkinStreak(data, me)} 天</span></div>
          <Progress value={check.pct} className="progress-spacer" />
          <div className="rail-note">{!check.total ? '还没有打卡计划。' : pendingCheckins.length ? `${pendingCheckins.slice(0, 2).map((p: any) => p.name).join('、')}还没完成。` : '今天的打卡都完成了。'}</div>
          <button type="button" className="btn sm block" onClick={() => go('checkin')}>去打卡</button>
        </div>
        <div className="rail-card">
          <h2>接下来的日子</h2>
          {soon.length ? soon.map(({ m, n }: any) => <RailEvent key={m.id} m={m} n={n} onClick={() => go('countdown')} />) : <div className="rail-note">还没有纪念日。</div>}
        </div>
        <div className="rail-card">
          <h2>小岛状态</h2>
          <div className="rail-stats">
            <div className="rail-stat"><b>{stats.photos}</b><small>张照片</small></div>
            <div className="rail-stat"><b>{stats.diaries}</b><small>篇日常</small></div>
            <div className="rail-stat"><b>{stats.wishesDone}</b><small>个约定</small></div>
            <div className="rail-stat"><b>{stats.days.toLocaleString('zh-CN')}</b><small>天在一起</small></div>
          </div>
        </div>
      </>}

      {uid === 'diary' && <>
        <div className="rail-card">
          <h2>这个月</h2>
          <span className="rail-big">{monthDiaries.length}<small>篇日常</small></span>
          <div className="rail-stats" style={{ marginTop: 10 }}>
            <span className="rail-stat"><b>{happy}</b><small>开心</small></span>
            <span className="rail-stat"><b>{miss}</b><small>想念</small></span>
          </div>
          <div className="rail-note">把普通的一天写下来，它就不再普通。</div>
          <button type="button" className="btn sm block" onClick={() => openModal('diary')}>写一篇</button>
        </div>
        <div className="rail-card">
          <h2>私密内容</h2>
          <div className="rail-note" style={{ margin: 0 }}>{privateCount ? `有 ${privateCount} 条私密日常等你解锁。口令只在本次浏览里有效。` : '还没有私密日常。'}</div>
        </div>
      </>}

      {uid === 'album' && <>
        <div className="rail-card">
          <h2>相册</h2>
          <span className="rail-big">{photos}<small>张照片</small></span>
          <div className="rail-note">本月新增 {monthPhotos} 张{uploadAgo === null ? '。' : `，最近一次上传在 ${uploadAgo} 天前。`}</div>
          <button type="button" className="btn sm block" onClick={() => openModal('album')}>上传照片</button>
        </div>
        <div className="rail-card">
          <h2>小提示</h2>
          <div className="rail-note" style={{ margin: 0 }}>列表用缩略图，点开后才是原图。灯箱支持左右键切换。</div>
        </div>
      </>}

      {uid === 'footprint' && <>
        <div className="rail-card">
          <h2>带定位照片</h2>
          <span className="rail-big">{photos}<small>张</small></span>
          <div className="rail-note">照片带 GPS 时会自动落到地图上。</div>
          <button type="button" className="btn sm block" onClick={() => openModal('album')}>加照片</button>
        </div>
        <div className="rail-card">
          <h2>小提示</h2>
          <div className="rail-note" style={{ margin: 0 }}>点地图上的照片可以查看详情和拍摄位置。</div>
        </div>
      </>}

      {uid === 'promise' && <div className="rail-card">
        <h2>完成度</h2>
        <span className="rail-big">{stats.wishesDone}<small>/ {wishTotal} 件</small></span>
        <Progress value={wishPct} className="progress-spacer" />
        <div className="rail-note">{wishTotal > stats.wishesDone ? `还有 ${wishTotal - stats.wishesDone} 件想一起做。` : wishTotal ? '想做的事都完成了。' : '还没有约定。'}</div>
        <button type="button" className="btn sm block" onClick={() => openModal('wish')}>加一个约定</button>
      </div>}

      {uid === 'checkin' && <div className="rail-card">
        <h2>连续打卡</h2>
        <span className="rail-big">{checkinStreak(data, me)}<small>天</small></span>
        <div className="rail-note">{check.total && check.count >= check.total ? '今天的打卡都完成了。' : '每天一点点，也算数。'}</div>
        <div className="week" style={{ marginTop: 0 }}>{week.map((d, i) => <span className={'day-cell' + (d.today ? ' is-today' : '')} key={i}><span className={'day-dot' + (d.done ? ' is-done' : '')}>{d.label}</span></span>)}</div>
      </div>}

      {uid === 'countdown' && <>
        <div className="rail-card">
          <h2>今年还剩</h2>
          <span className="rail-big">{(data?.moments || []).length}<small>个日子</small></span>
          <div className="rail-note">{soon[0] ? `最近的是${soon[0].m.name}，还有 ${soon[0].n} 天。` : '还没有纪念日。'}</div>
          <button type="button" className="btn sm block" onClick={() => openModal('moment')}>新增纪念日</button>
        </div>
        <div className="rail-card">
          <h2>接下来的日子</h2>
          {soon.length ? soon.map(({ m, n }: any) => <RailEvent key={m.id} m={m} n={n} onClick={() => go('countdown')} />) : <div className="rail-note">还没有纪念日。</div>}
        </div>
      </>}

      {uid === 'message' && <>
        <div className="rail-card">
          <h2>今日留言</h2>
          <span className="rail-big">{todayMessages.length}<small>条</small></span>
          <div className="rail-note">{todayMessages.length ? '今天已经有一句留给对方了。' : '今天还没有留言。'}</div>
          <button type="button" className="btn sm block" onClick={() => openModal('message')}>写一句</button>
        </div>
        <div className="rail-card">
          <h2>小提示</h2>
          <div className="rail-note" style={{ margin: 0 }}>留言会出现在对方首页的提醒里，重要的话也可以置顶。</div>
        </div>
      </>}

      {uid === 'tools' && <>
        <div className="rail-card">
          <h2>今天的决定</h2>
          <div className="rail-note">把菜单交给小岛，摇一摇就有答案。</div>
          <button type="button" className="btn sm block" onClick={() => go('tools')}>去摇一摇</button>
        </div>
        <div className="rail-card">
          <h2>小提示</h2>
          <div className="rail-note" style={{ margin: 0 }}>把选项缩小到两三个，决定会更快。</div>
        </div>
      </>}

      {uid === 'games' && <>
        <div className="rail-card">
          <h2>游戏厅</h2>
          <span className="rail-big">3<small>款可玩</small></span>
          <div className="rail-note">五子棋、糖果四子棋、情侣飞行棋，都支持联机和同屏。</div>
        </div>
        <div className="rail-card">
          <h2>联机提示</h2>
          <div className="rail-note" style={{ margin: 0 }}>输入同一间 4 位房号就能坐在一起，断线后还能续战。</div>
        </div>
      </>}

      {uid === 'about' && <>
        <div className="rail-card">
          <h2>站点</h2>
          <span className="rail-big">{APP_VER}</span>
          <div className="rail-note">LoveSite 小岛 · 自托管 · 只属于两个人。</div>
        </div>
        <div className="rail-card">
          <h2>数据</h2>
          <div className="rail-stats">
            <span className="rail-stat"><b>{stats.days.toLocaleString('zh-CN')}</b><small>天在一起</small></span>
            <span className="rail-stat"><b>{stats.photos}</b><small>张照片</small></span>
          </div>
        </div>
      </>}

      {uid === 'more' && <>
        <div className="rail-card">
          <h2>当前外观</h2>
          <div className="rail-note">配色和明暗会实时应用到整个小岛。</div>
          <button type="button" className="btn sm block" onClick={() => openModal('allFeatures')}>查看全部功能</button>
        </div>
        <div className="rail-card">
          <h2>设计预览</h2>
          <div className="rail-note" style={{ margin: 0 }}>方案 A · 仪表盘<br />页面 220ms · 弹层 280ms<br />动效可关闭或跟随系统。</div>
        </div>
      </>}

      {uid === 'design' && <>
        <div className="rail-card">
          <h2>首页布局</h2>
          <div className="rail-note" style={{ margin: 0 }}>概览卡片、快捷开始和今日待办都可以单独显示、隐藏和排序。</div>
        </div>
        <div className="rail-card">
          <h2>小提示</h2>
          <div className="rail-note" style={{ margin: 0 }}>隐藏的快捷入口仍然可以在「全部功能」里找到，不会丢。</div>
        </div>
      </>}

      <div className="rail-note">慢慢过，好好记。<br />小岛替我们收着。</div>
    </aside>
  )
}

export function TabBar({ route, go, onCompose }: any) {
  const key = activeKey(route)
  const items = [
    { k: 'home', t: '首页', ic: 'home' },
    { k: 'diary', t: '日常', ic: 'book' },
    null,
    { k: 'album', t: '相册', ic: 'image' },
    { k: 'more', t: '更多', ic: 'more' },
  ]
  return (
    <nav className="tabbar" aria-label="底部导航">
      {items.map((n) => n ? (
        <button key={n.k} type="button" className={'tab' + (key === n.k ? ' is-active' : '')} onClick={() => go(n.k)}>
          <Icon name={n.ic} size={20} /><span>{n.t}</span>
        </button>
      ) : (
        <button key="plus" type="button" className="tab plus" aria-label="写日常" onClick={onCompose}><Icon name="plus" size={22} /></button>
      ))}
    </nav>
 )
}

export function Screen({ route, dir, children }: { route: string; dir: number; children: ReactNode }) {
  return (
    <section className={'screen is-active'} data-screen={route} key={route}>
      <div className={dir === -1 ? 'screen-inner back' : 'screen-inner'}>{children}</div>
    </section>
  )
}

export { activeKey, subParent }
