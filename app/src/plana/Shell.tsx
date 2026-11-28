import type { ReactNode } from 'react'
import { Avatar, Progress } from './ui'
import { Icon } from './PlanAIcon'
import { checkinStreak, checkinToday, homeStats, momentLabel, upcomingMoments, visibleDiaries } from './selectors'
import { fmtDT } from '../shared'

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
    { k: 'diary', t: '日常', ic: 'book' },
    { k: 'album', t: '相册', ic: 'image' },
    { k: 'footprint', t: '足迹', ic: 'map' },
  ] },
  { label: '我们', items: [
    { k: 'promise', t: '清单', ic: 'list' },
    { k: 'checkin', t: '打卡', ic: 'check-circle' },
    { k: 'more', t: '更多', ic: 'more' },
  ] },
]

const activeKey = (route: string) => ['design', 'tilemgr', 'backup'].includes(route) ? 'more' : route === 'album-view' ? 'album' : ['games', 'gomoku', 'gomoku-play', 'gomoku-local', 'c4', 'c4-play', 'fly', 'fly-play', 'fly-local'].includes(route) ? 'games' : route
const subParent = (route: string) => ['album-view'].includes(route) ? 'album' : (['gomoku', 'gomoku-play', 'gomoku-local', 'c4', 'c4-play', 'fly', 'fly-play', 'fly-local'].includes(route) ? 'games' : 'home')

export function Sidebar({ route, go, setting, me }: any) {
  const active = activeKey(route)
  return (
    <aside className="sidebar" aria-label="主导航">
      <div className="brand"><Icon name="leaf-heart" size={18} /> LoveSite</div>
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
          <span className="grow"><b>{me?.nickName || me?.username || '我'}</b><small>{setting?.names || '我们的小岛'}</small></span>
          <Icon name="chevron" size={14} />
        </button>
      </div>
    </aside>
  )
}

export function TopBar({ title, kicker, canBack, onBack, onSearch, onFootprint, onNotices, noticeN, night, onNight }: any) {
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
        <button type="button" className="icon-btn" aria-label="切换深浅色" onClick={onNight}><Icon name={night ? 'heart-fill' : 'heart'} size={18} /></button>
      </div>
    </header>
  )
}

function RailEvent({ m, n, onClick }: any) {
  return (
    <button type="button" className="rail-event" onClick={onClick}>
      <span className="event-date"><b>{n === 0 ? '今天' : n}</b><small>{n === 0 ? '' : '天'}</small></span>
      <span className="grow"><b>{m.name}</b><small>{momentLabel(m)}{m.yearly ? ' · 每年' : ''}</small></span>
    </button>
  )
}

export function Rail({ route, data, me, unlocked, go, onProfile }: any) {
  const s = data?.setting || {}
  const stats = homeStats(data, unlocked)
  const check = checkinToday(data, me)
  const soon = upcomingMoments(data).slice(0, 3)
  const diaries = visibleDiaries(data, unlocked)
  const photos = stats.photos
  const uid = activeKey(route)
  return (
    <aside className="rail" aria-label="小岛侧栏">
      <button type="button" className="rail-profile" onClick={onProfile}>
        <Avatar rec={me} size={42} fallback="heart" />
        <div><b>{s.names || `${me?.nickName || '我'} & 小满`}</b><small>在一起第 {stats.days} 天</small></div>
      </button>

      {uid === 'home' && <>
        <div className="rail-card">
          <div className="progress-top"><span className="rail-big">{check.count}<small>/{check.total || 0} 项</small></span><span className="mood"><i className="mood-dot mood-calm" />连续 {checkinStreak(data, me)} 天</span></div>
          <Progress value={check.pct} />
          <div className="rail-note">{check.total && check.count >= check.total ? '今天的打卡都完成了。' : check.total ? '今天还没打卡的计划，晚点记得补上。' : '还没有打卡计划。'}</div>
          <button type="button" className="btn sm ghost block" onClick={() => go('checkin')}>去打卡 <Icon name="chevron" size={13} /></button>
        </div>
        <div className="rail-card">
          <div className="rail-card-head"><h2>临近的日子</h2><button className="text-btn" onClick={() => go('countdown')}>全部</button></div>
          {soon.length ? soon.map(({ m, n }: any) => <RailEvent key={m.id} m={m} n={n} onClick={() => go('countdown')} />) : <div className="rail-note">还没有纪念日。</div>}
        </div>
        <div className="rail-card">
          <div className="rail-card-head"><h2>小岛数字</h2></div>
          <div className="rail-stats">
            <div className="rail-stat"><b>{stats.diaries}</b><small>篇日常</small></div>
            <div className="rail-stat"><b>{photos}</b><small>张照片</small></div>
            <div className="rail-stat"><b>{stats.messages}</b><small>条留言</small></div>
            <div className="rail-stat"><b>{stats.wishes}</b><small>约定完成</small></div>
          </div>
        </div>
      </>}

      {uid === 'diary' && <div className="rail-card">
        <div className="rail-card-head"><h2>最近写下</h2><button className="text-btn" onClick={() => go('diary')}>查看</button></div>
        {diaries.slice(0, 3).map((d: any) => <button key={d.id} className="rail-event" onClick={() => go('diary')}><span className="event-date"><Icon name="book" size={16} /></span><span className="grow"><b>{d.title || (d.text || '').slice(0, 12)}</b><small>{fmtDT(d.created)}</small></span></button>)}
        {!diaries.length && <div className="rail-note">还没有日常，写第一篇吧。</div>}
      </div>}

      {uid === 'album' && <div className="rail-card">
        <div className="rail-card-head"><h2>照片</h2><button className="text-btn" onClick={() => go('album')}>全部</button></div>
        <div className="rail-stats"><div className="rail-stat"><b>{photos}</b><small>张照片</small></div><div className="rail-stat"><b>{stats.albums}</b><small>本相册</small></div></div>
        <div className="rail-note">拍下来的日子，会慢慢长成一座岛。</div>
      </div>}

      {uid === 'footprint' && <div className="rail-card"><div className="rail-card-head"><h2>足迹</h2></div><div className="rail-big">{photos}<small> 个地点线索</small></div><div className="rail-note">带 GPS 的照片会自动落到地图上。</div></div>}

      {uid === 'promise' && <div className="rail-card"><div className="rail-card-head"><h2>清单进度</h2></div><div className="rail-big">{stats.wishes}<small> 完成</small></div><Progress value={data?.wishes?.length ? (data.wishes.filter((w: any) => w.done).length / data.wishes.length) * 100 : 0} /><div className="rail-note">一件一件，把想做的事变成做过的事。</div></div>}

      {uid === 'checkin' && <div className="rail-card"><div className="rail-card-head"><h2>今天</h2></div><div className="rail-big">{check.count}<small>/{check.total || 0} 项</small></div><Progress value={check.pct} /><div className="rail-note">连续 {checkinStreak(data, me)} 天。</div></div>}

      {uid === 'countdown' && <div className="rail-card"><div className="rail-card-head"><h2>下一个日子</h2></div>{soon.slice(0, 2).map(({ m, n }: any) => <RailEvent key={m.id} m={m} n={n} onClick={() => go('countdown')} />)}{!soon.length && <div className="rail-note">还没有纪念日。</div>}</div>}

      {uid === 'message' && <div className="rail-card"><div className="rail-card-head"><h2>留言板</h2></div><div className="rail-big">{stats.messages}<small> 条</small></div><div className="rail-note">想说的话，留在这里。</div></div>}

      {uid === 'tools' && <div className="rail-card"><div className="rail-card-head"><h2>今天吃什么</h2></div><div className="rail-note">把菜单交给小岛，摇一摇就有答案。</div><button className="btn sm ghost block" onClick={() => go('tools')}>去摇一摇</button></div>}

      {uid === 'games' && <div className="rail-card"><div className="rail-card-head"><h2>游戏厅</h2></div><div className="rail-note">五子棋、四子棋、飞行棋。输赢都记在小岛上。</div><button className="btn sm ghost block" onClick={() => go('games')}>进入游戏厅</button></div>}

      {uid === 'about' && <div className="rail-card"><div className="rail-card-head"><h2>我们</h2></div><div className="rail-note">{s.story || '在「更多 · 关于我们」里写下属于你们的篇章。'}</div><div className="rail-stats" style={{ marginTop: 10 }}><div className="rail-stat"><b>{stats.days}</b><small>天</small></div><div className="rail-stat"><b>{stats.photos}</b><small>张照片</small></div></div></div>}

      {uid === 'more' && <div className="rail-card"><div className="rail-card-head"><h2>当前登录</h2></div><div className="rail-profile" style={{ padding: 0 }}><Avatar rec={me} size={36} /><div><b>{me?.nickName || me?.username || '我'}</b><small>{s.siteName || 'LoveSite'}</small></div></div><button className="btn sm ghost block" onClick={() => go('design')}><Icon name="settings" size={14} /> 小岛设计</button></div>}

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
