import { useState } from 'react'
import { pb, quiet, showToast } from '../core'
import { compressImg, fmtDT, MAX_ALBUM_PHOTOS } from '../shared'
import { readExif } from '../utils'
import { Icon } from './PlanAIcon'
import { Avatar, Button, Card, Empty } from './ui'

export function AlbumPage({ data, reload, go, setModal, openPhoto }: any) {
  const [view, setView] = useState<'feed' | 'grid'>('feed')
  const albums = data.albums || []
  const total = albums.reduce((n: number, a: any) => n + (a.photos || []).length, 0)
  const like = async (a: any) => {
    try { await pb.collection('albums').update(a.id, { 'likes+': 1 }); await reload() } catch (e) { quiet(e) }
  }
  const open = async (a: any) => {
    go('album-view', a.id)
    try { await pb.collection('albums').update(a.id, { 'views+': 1 }) } catch {}
  }
  const photoItems = (a: any) => (a.photos || []).map((f: string) => ({ url: pb.files.getURL(a, f), file: f, albumId: a.id, caption: a.name, exif: (() => { try { return (JSON.parse(a.exifs || '{}') || {})[f] || null } catch { return null } })() }))
  return (
    <>
      <div className="screen-head">
        <p className="screen-sub">把喜欢的瞬间收进来，慢慢看。</p>
        <Button type="primary" size="small" onClick={() => setModal('album')}><Icon name="camera" size={15} /> 发布动态</Button>
      </div>
      <div className="album-tabs" role="tablist" aria-label="相册视图">
        <button type="button" className={'album-tab' + (view === 'feed' ? ' is-active' : '')} role="tab" aria-selected={view === 'feed'} onClick={() => setView('feed')}>动态</button>
        <button type="button" className={'album-tab' + (view === 'grid' ? ' is-active' : '')} role="tab" aria-selected={view === 'grid'} onClick={() => setView('grid')}>相册</button>
        <span className="mut" style={{ marginLeft: 'auto', alignSelf: 'center' }}>{albums.length} 个瞬间 · {total} 张</span>
      </div>
      {view === 'feed' && <div className="album-view stagger">
        {albums.map((a: any, i: number) => (
          <Card className="photo-post" key={a.id} style={{ '--i': i } as any}>
            <div className="post-head">
              <Avatar rec={a.expand?.member} size={34} fallback="image" />
              <span className="post-meta"><b>{a.expand?.member?.nickName || '岛民'}</b><small>{fmtDT(a.created)}</small></span>
              <span className="pill">{(a.photos || []).length} 张</span>
            </div>
            <button type="button" className="post-title" onClick={() => open(a)}>{a.name}</button>
            {!!a.note && <p className="post-note">{a.note}</p>}
            {(a.photos || []).length ? <div className="post-wall">
              {(a.photos || []).slice(0, 4).map((f: string, j: number) => (
                <button type="button" className="photo-btn" key={f} onClick={() => openPhoto(photoItems(a), j)}>
                  <img src={pb.files.getURL(a, f, { thumb: '600x600' })} alt="" loading="lazy" />
                </button>
              ))}
            </div> : <Empty>这本还空着，点开传第一张。</Empty>}
            <div className="post-foot">
              <button type="button" className="like-btn" onClick={() => like(a)}><Icon name="heart" size={15} /><span>{a.likes || 0}</span></button>
              <button type="button" className="text-btn" onClick={() => open(a)}><Icon name="image" size={14} /> {(a.photos || []).length} 张</button>
              <span className="mut" style={{ marginLeft: 'auto' }}><Icon name="info" size={13} /> {a.views || 0} 次浏览</span>
            </div>
          </Card>
        ))}
        {!albums.length && <Empty>还没有相册，点「发布动态」发第一组。</Empty>}
      </div>}
      {view === 'grid' && <div className="album-view">
        <div className="album-grid stagger">
          {albums.map((a: any, i: number) => (
            <button type="button" className="album-card" key={a.id} style={{ '--i': i } as any} onClick={() => open(a)}>
              <span className="album-cover">{a.cover || a.photos?.[0] ? <img src={pb.files.getURL(a, a.cover || a.photos[0], { thumb: '600x600' })} alt="" loading="lazy" /> : <Icon name="image" size={28} />}</span>
              <span className="album-body"><b>{a.name}</b><small>{(a.photos || []).length} 张 · {fmtDT(a.created).slice(5, 10)}</small></span>
            </button>
          ))}
          {!albums.length && <Empty>还没有相册。</Empty>}
        </div>
        <p className="album-note"><Icon name="image" size={13} /> 点击相册查看这本的全部照片。</p>
      </div>}
    </>
  )
}

export function AlbumDetailPage({ id, data, reload, edit, openPhoto }: any) {
  const album = data.albums.find((x: any) => x.id === id)
  const [busy, setBusy] = useState(false)
  if (!album) return <Empty>这本相册不存在或已被删除。</Empty>
  const ps: string[] = album.photos || []
  const items = ps.map((f) => ({ url: pb.files.getURL(album, f), file: f, albumId: album.id, caption: album.name, exif: (() => { try { return (JSON.parse(album.exifs || '{}') || {})[f] || null } catch { return null } })() }))
  const exOf = (f: string) => { try { return (JSON.parse(album.exifs || '{}') || {})[f] || null } catch { return null } }
  const addMore = async (raw: File[]) => {
    if (!raw.length) return
    const room = MAX_ALBUM_PHOTOS - ps.length
    if (room <= 0) { showToast(`每本相册最多 ${MAX_ALBUM_PHOTOS} 张`); return }
    const files = raw.slice(0, room)
    setBusy(true)
    let ok = 0, bad = 0
    let ex: any = {}
    try { ex = JSON.parse(album.exifs || '{}') } catch { ex = {} }
    let cur = [...ps]
    for (const src of files) {
      try {
        const info = await readExif(src).catch(() => null)
        const f = await compressImg(src)
        const rec: any = await pb.collection('albums').update(album.id, { 'photos+': f })
        const added = (rec.photos || []).filter((n: string) => !cur.includes(n))
        if (info && added.length === 1) ex[added[0]] = info
        cur = rec.photos || cur; ok++
      } catch { bad++ }
    }
    if (ok && Object.keys(ex).length) await pb.collection('albums').update(album.id, { exifs: JSON.stringify(ex) }).catch(() => {})
    if (bad && ok) showToast(`${ok} 张已加入，${bad} 张失败`)
    else if (bad) showToast(`${bad} 张都没传上去`)
    else if (ok > 1) showToast(`已加入 ${ok} 张`)
    setBusy(false); await reload()
  }
  return (
    <>
      <Card className="photo-post album-detail">
        <div className="post-head">
          <Avatar rec={album.expand?.member} size={34} fallback="image" />
          <span className="post-meta"><b>{album.expand?.member?.nickName || '岛民'}</b><small>{fmtDT(album.created)}</small></span>
          <span className="pill">{ps.length} 张</span>
        </div>
        <h2 className="post-title">{album.name}</h2>
        {!!album.note && <p className="post-note">{album.note}</p>}
        <div className="post-foot" style={{ marginTop: 2 }}>
          <span className="mut"><Icon name="info" size={13} /> {album.views || 0}</span>
          <span className="mut"><Icon name="heart" size={13} /> {album.likes || 0}</span>
          <label className="btn sm ghost" style={{ marginLeft: 'auto' }}><Icon name="plus" size={14} /> {busy ? '上传中…' : '加照片'}<input type="file" accept="image/*" multiple style={{ display: 'none' }} onChange={(e) => { const fs = [...(e.target.files || [])]; e.currentTarget.value = ''; addMore(fs) }} /></label>
          <button type="button" className="btn sm ghost" onClick={() => edit('album-edit', album)}><Icon name="write" size={14} /> 编辑 / 删除</button>
        </div>
      </Card>
      <div className="photo-grid">
        {ps.map((f, i) => (
          <button type="button" className="photo-tile" key={f} onClick={() => openPhoto(items, i)}>
            <img src={pb.files.getURL(album, f, { thumb: '600x600' })} alt="" loading="lazy" />
            {!!exOf(f)?.gps && <span className="photo-badge"><Icon name="map" size={12} /></span>}
          </button>
        ))}
        {!ps.length && <Empty>这本还空着，点上方「加照片」。</Empty>}
      </div>
    </>
  )
}
