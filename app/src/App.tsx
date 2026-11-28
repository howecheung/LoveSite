import { useEffect, useState, useRef, useCallback, lazy, Suspense } from 'react'
import { pb, quiet, LS, SS, getSettings } from './core'
import './plana/plan-a.css'
import './plana/games.css'
import { today, buildNotices } from './shared'
import { Login } from './plana/Login'
import { Home } from './plana/Home'
import { DiaryPage } from './plana/Diary'
import { AlbumPage, AlbumDetailPage } from './plana/Album'
import { WishesPage, CheckinPage, MomentsPage, MessagesPage, ToolsPage, AboutPage } from './plana/Pages'
import { DesignPage } from './plana/Design'
import { MorePage, BackupPage } from './plana/More'
import { ModalHost } from './plana/Sheets'
import { Lightbox } from './plana/Lightbox'
import { MAIN_ROUTES, SCREEN_META, Sidebar, TopBar, Rail, TabBar, Screen } from './plana/Shell'

const loadGomoku = () => import('./Gomoku')
const loadC4 = () => import('./Connect4')
const loadFly = () => import('./Flying')
const loadFoot = () => import('./Footprint')
const Footprint = lazy(() => loadFoot().then((m) => ({ default: m.Footprint })))
const Games = lazy(() => loadGomoku().then((m) => ({ default: m.Games })))
const GomokuHome = lazy(() => loadGomoku().then((m) => ({ default: m.GomokuHome })))
const GomokuLive = lazy(() => loadGomoku().then((m) => ({ default: m.GomokuLive })))
const GomokuLocal = lazy(() => loadGomoku().then((m) => ({ default: m.GomokuLocal })))
const C4Home = lazy(() => loadC4().then((m) => ({ default: m.C4Home })))
const C4Live = lazy(() => loadC4().then((m) => ({ default: m.C4Live })))
const FlyHome = lazy(() => loadFly().then((m) => ({ default: m.FlyHome })))
const FlyLive = lazy(() => loadFly().then((m) => ({ default: m.FlyLive })))
const FlyLocal = lazy(() => loadFly().then((m) => ({ default: m.FlyLocal })))

const useDevice = () => {
  const [device, setDevice] = useState(() => window.innerWidth >= 900 ? 'desktop' : 'mobile')
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 899px)')
    const on = () => setDevice(mq.matches ? 'mobile' : 'desktop')
    on()
    mq.addEventListener('change', on)
    window.addEventListener('resize', on)
    return () => { mq.removeEventListener('change', on); window.removeEventListener('resize', on) }
  }, [])
  return device
}

export default function App() {
  const [authed, setAuthed] = useState(pb.authStore.isValid)
  useEffect(() => {
    if (pb.authStore.isValid) {
      // token 可能只在服务端失效（改密/换设备），主动刷新一次，避免列表被规则过滤成空站
      pb.collection('members').authRefresh().catch((e: any) => {
        if (e?.status === 401 || e?.status === 403) pb.authStore.clear()
      })
    }
    const off = pb.authStore.onChange(() => {
      if (!pb.authStore.isValid) SS.del('lk')
      setAuthed(pb.authStore.isValid)
    })
    return () => { try { off() } catch { /* ignore */ } }
  }, [])
  if (!authed) return <Login onOK={() => setAuthed(true)} />
  return <Site onOut={() => { SS.del('lk'); pb.authStore.clear(); setAuthed(false) }} />
}

function Site({ onOut }: any) {
  const device = useDevice()
  const [me, setMe] = useState<any>(pb.authStore.record || {})
  const [route, setRoute] = useState('home')
  const [loaded, setLoaded] = useState(false)
  const [data, setData] = useState<any>({ setting: null, diaries: [], albums: [], moments: [], wishes: [], messages: [], checkins: [], ckrecords: [], comments: [], members: [] })
  const [unlocked, setUnlocked] = useState(!!SS.get('lk'))
  useEffect(() => { const t = setInterval(() => { const v = !!SS.get('lk'); setUnlocked((o) => o === v ? o : v) }, 900); return () => clearInterval(t) }, [])
  const [modal, setModal] = useState<string | null>(null)
  const [rec, setRec] = useState<any>(null)
  const edit = (kind: string, r?: any) => { setRec(r || null); setModal(kind) }
  const busy = useRef(false)
  const pending = useRef(false)
  const [dir, setDir] = useState(0)
  const [ctx, setCtx] = useState<any>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const [lightbox, setLightbox] = useState<{ items: any[]; index: number } | null>(null)

  const load = useCallback(async function run() {
    if (busy.current) { pending.current = true; return }
    busy.current = true
    try {
      const [setting, diaries, albums, moments, wishes, messages, checkins, ckrecords, comments, members] = await Promise.all([
        getSettings().catch(quiet),
        pb.collection('diaries').getFullList({ sort: '-created', expand: 'member' }).catch(quiet),
        pb.collection('albums').getFullList({ sort: '-created', expand: 'member' }).catch(quiet),
        pb.collection('moments').getFullList({ sort: 'day' }).catch(quiet),
        pb.collection('wishes').getFullList({ sort: '-created' }).catch(quiet),
        pb.collection('messages').getFullList({ sort: '-created', expand: 'member' }).catch(quiet),
        pb.collection('checkins').getFullList({ sort: 'created' }).catch(quiet),
        pb.collection('ckrecords').getFullList({ sort: '-day' }).catch(quiet),
        pb.collection('comments').getFullList({ sort: 'id', expand: 'member' }).catch(quiet),
        pb.collection('members').getFullList().catch(quiet),
      ])
      setData({ setting, diaries: diaries || [], albums: albums || [], moments: moments || [], wishes: wishes || [], messages: messages || [], checkins: checkins || [], ckrecords: ckrecords || [], comments: comments || [], members: members || [] })
    } finally {
      busy.current = false
      setMe(pb.authStore.record || {})
      setLoaded(true)
      if (pending.current) { pending.current = false; setTimeout(run, 0) }
    }
  }, [])

  useEffect(() => {
    load()
    const cols = ['diaries', 'albums', 'moments', 'wishes', 'messages', 'checkins', 'ckrecords', 'settings', 'comments', 'members']
    let t: any = null
    const h = () => { clearTimeout(t); t = setTimeout(load, 250) }
    cols.forEach((c) => pb.collection(c).subscribe('*', h).catch(quiet))
    return () => { clearTimeout(t); cols.forEach((c) => pb.collection(c).unsubscribe('*').catch(quiet)) }
  }, [load])

  const [imgQ, setImgQ] = useState(() => LS.get('ai-img') === 'hd' ? 'hd' : 'lite')
  useEffect(() => { LS.set('ai-img', imgQ) }, [imgQ])
  const [theme, setTheme] = useState(() => LS.get('ai-theme') === 'rose' ? 'rose' : 'island')
  const [mode, setMode] = useState<'light' | 'dark' | 'auto'>(() => {
    const v = LS.get('ai-mode')
    if (v === 'light' || v === 'dark' || v === 'auto') return v
    if (LS.get('ai-night-auto') === '1') return 'auto'
    return LS.get('ai-night') === '1' ? 'dark' : 'light'
  })
  const [sysDark, setSysDark] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches)
  const night = mode === 'dark' || (mode === 'auto' && sysDark)
  useEffect(() => {
    LS.set('ai-theme', theme); LS.set('ai-mode', mode); LS.del('ai-night'); LS.del('ai-night-auto')
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const on = () => setSysDark(mq.matches)
    on(); mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [theme, mode])
  useEffect(() => {
    const bg = theme === 'island' ? (night ? '#2b4536' : '#8cc6a0') : (night ? '#241d29' : '#f4e9ec')
    document.body.style.background = bg
    const meta = document.querySelector('meta[name="theme-color"]') || (() => { const m = document.createElement('meta'); m.setAttribute('name', 'theme-color'); document.head.appendChild(m); return m })()
    meta.setAttribute('content', bg)
  }, [theme, night])

  const noticeN = buildNotices(data, me).length
  const stack = useRef<string[]>([])
  const go = (k: string, arg?: any, repl?: boolean) => {
    if (arg !== undefined) setCtx(arg)
    if (MAIN_ROUTES.includes(k)) stack.current = []
    else if (!repl && k !== route) stack.current = [...stack.current.slice(-10), route]
    setDir(!MAIN_ROUTES.includes(route) && MAIN_ROUTES.includes(k) ? -1 : MAIN_ROUTES.includes(route) && !MAIN_ROUTES.includes(k) ? 1 : 0)
    setRoute(k)
    setModal(null); setRec(null); setLightbox(null)
    requestAnimationFrame(() => scrollRef.current?.scrollTo({ top: 0 }))
  }
  const back = () => {
    const prev = stack.current.pop() || 'home'
    setDir(-1); setRoute(prev); setModal(null); setRec(null); setLightbox(null)
    requestAnimationFrame(() => scrollRef.current?.scrollTo({ top: 0 }))
  }
  useEffect(() => {
    if (LS.get('ai-remind') !== '1') return
    const check = () => {
      try {
        const day = today()
        if (LS.get('ai-remind-day') === day) return
        if (!('Notification' in window) || Notification.permission !== 'granted') return
        const n = buildNotices(data, me)
        if (!n.length) return
        new Notification(data.setting?.siteName || 'LoveSite', { body: n.slice(0, 2).map((x: any) => x.t).join('；'), icon: '/icons/icon-192.png' })
        LS.set('ai-remind-day', day)
      } catch { /* ignore */ }
    }
    const t = setInterval(check, 30 * 60000)
    const s = setTimeout(check, 6000)
    return () => { clearInterval(t); clearTimeout(s) }
  }, [data, me])

  const meta = SCREEN_META[route] || { kicker: '', title: '' }
  const isMobile = device === 'mobile'
  const homeTitle = route === 'home' ? (isMobile ? 'LoveSite' : meta.title) : meta.title
  const kicker = route === 'home' && isMobile ? '' : meta.kicker
  const canBack = route !== 'home' && !MAIN_ROUTES.includes(route)
  const openPhoto = (items: any[], index: number) => setLightbox({ items, index })
  const closeModal = () => { setModal(null); setRec(null) }
  const deletePhoto = async (item: any) => {
    const album = data.albums.find((a: any) => a.id === item.albumId)
    if (!album || !item.file) return
    if (!confirm('删除这张照片？删除后不可恢复。')) return
    const rest = (album.photos || []).filter((f: string) => f !== item.file)
    const patch: any = { photos: rest.length ? rest : '' }
    if (album.cover === item.file) patch.cover = rest[0] || ''
    try { await pb.collection('albums').update(album.id, patch); setLightbox(null); await load() } catch (e) { quiet(e) }
  }

  const content = (() => {
    if (route === 'home') return <Home data={data} me={me} unlocked={unlocked} go={go} setModal={setModal} edit={edit} openPhoto={openPhoto} reload={load} />
    if (route === 'diary') return <DiaryPage data={data} reload={load} me={me} unlocked={unlocked} edit={edit} setModal={setModal} openPhoto={openPhoto} />
    if (route === 'album') return <AlbumPage data={data} reload={load} go={go} setModal={setModal} openPhoto={openPhoto} />
    if (route === 'album-view') return <AlbumDetailPage id={ctx} data={data} reload={load} go={go} edit={edit} openPhoto={openPhoto} />
    if (route === 'footprint') return <Footprint data={data} unlocked={unlocked} />
    if (route === 'promise') return <WishesPage data={data} reload={load} setModal={setModal} edit={edit} />
    if (route === 'checkin') return <CheckinPage data={data} reload={load} me={me} setModal={setModal} edit={edit} />
    if (route === 'countdown') return <MomentsPage data={data} setModal={setModal} edit={edit} />
    if (route === 'message') return <MessagesPage data={data} setModal={setModal} edit={edit} myId={me?.id} reload={load} />
    if (route === 'tools') return <ToolsPage data={data} reload={load} />
    if (route === 'about') return <AboutPage data={data} setModal={setModal} go={go} unlocked={unlocked} />
    if (route === 'more') return <MorePage data={data} me={me} go={go} setModal={setModal} theme={theme} setTheme={setTheme} mode={mode} setMode={setMode} imgQ={imgQ} setImgQ={setImgQ} onOut={onOut} />
    if (route === 'backup') return <BackupPage reload={load} />
    if (route === 'design' || route === 'tilemgr') return <DesignPage data={data} reload={load} />
    if (route === 'games') return <Games go={go} />
    if (route === 'gomoku') return <GomokuHome data={data} go={go} me={me} />
    if (route === 'gomoku-play') return <GomokuLive id={ctx} data={data} go={go} me={me} />
    if (route === 'gomoku-local') return <GomokuLocal data={data} go={go} />
    if (route === 'c4') return <C4Home go={go} data={data} me={me} />
    if (route === 'c4-play') return <C4Live id={ctx} data={data} go={go} me={me} />
    if (route === 'fly') return <FlyHome go={go} me={me} />
    if (route === 'fly-play') return <FlyLive id={ctx} go={go} me={me} />
    if (route === 'fly-local') return <FlyLocal go={go} data={data} />
    return null
  })()

  return (
    <div className="app" data-theme={theme} data-mode={night ? 'dark' : 'light'} data-device={device}>
      <div className="app-layout">
        <Sidebar route={route} go={go} setting={data.setting} me={me} />
        <main className="main">
          <TopBar title={homeTitle} kicker={kicker} canBack={canBack} onBack={back}
            onSearch={() => setModal('search')} onFootprint={() => go('footprint')} onNotices={() => setModal('notice')}
            noticeN={noticeN} night={night} onNight={() => setMode(night ? 'light' : 'dark')} />
          <div className="content">
            <div className={'content-scroll' + (route === 'footprint' ? ' footprint-scroll' : '')} ref={scrollRef}>
              <div className="content-inner">
                {loaded === false && <div className="pa-empty">小岛正在开门…</div>}
                {loaded !== false && (
                  <Suspense fallback={<div className="pa-empty">小岛正在开门…</div>}>
                    <Screen key={route} route={route} dir={dir}>{content}</Screen>
                  </Suspense>
                )}
              </div>
            </div>
          </div>
        </main>
        <Rail route={route} data={data} me={me} unlocked={unlocked} go={go} onProfile={() => setModal('profile')} />
      </div>
      <TabBar route={route} go={go} onCompose={() => setModal('diary')} />
      {modal && <ModalHost kind={modal} rec={rec} data={data} me={me} unlocked={unlocked} close={closeModal} reload={load} go={go} setUnlocked={setUnlocked} mode={mode} setMode={setMode} />}
      {lightbox && <Lightbox items={lightbox.items} index={lightbox.index} onIndex={(i) => setLightbox({ ...lightbox, index: i })} onClose={() => setLightbox(null)} onMap={() => { setLightbox(null); go('footprint') }} onDelete={lightbox.items.some((i: any) => i.albumId) ? deletePhoto : undefined} />}
    </div>
  )
}
