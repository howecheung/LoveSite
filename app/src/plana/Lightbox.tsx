import { useEffect, useState } from 'react'
import { Icon } from './PlanAIcon'

export type PhotoItem = { url: string; caption?: string; exif?: any; file?: string; from?: string }

export function Lightbox({ items, index, onIndex, onClose, onMap, onDelete }: {
  items: PhotoItem[]; index: number; onIndex: (i: number) => void; onClose: () => void; onMap?: () => void; onDelete?: (item: PhotoItem) => void
}) {
  const [info, setInfo] = useState(false)
  useEffect(() => {
    setInfo(false)
  }, [index])
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowLeft') onIndex((index + items.length - 1) % items.length)
      if (e.key === 'ArrowRight') onIndex((index + 1) % items.length)
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [index, items.length, onIndex, onClose])
  if (!items.length || index < 0 || !items[index]) return null
  const p = items[index]
  const e = p.exif || {}
  const gps = Array.isArray(e.gps) ? e.gps.map((n: any) => Number(n).toFixed(4)).join(', ') : ''
  const download = () => {
    const a = document.createElement('a')
    a.href = p.url
    a.download = p.file || 'photo'
    a.target = '_blank'
    a.click()
  }
  return (
    <div className="lightbox is-open" role="dialog" aria-modal="true" aria-label="照片查看" onClick={onClose}>
      <button className="lightbox-close" type="button" aria-label="关闭" onClick={onClose}><Icon name="close" size={20} /></button>
      <div className="lightbox-box" onClick={(e) => e.stopPropagation()}>
        <div className="lightbox-stage"><img src={p.url} alt={p.caption || ''} /></div>
        <div className="lightbox-bar">
          <button type="button" aria-label="上一张" onClick={() => onIndex((index + items.length - 1) % items.length)}><Icon name="arrow-left" size={18} /></button>
          <span className="lightbox-caption">{p.caption || '照片'} · {index + 1}/{items.length}</span>
          <div className="lightbox-actions">
            <button type="button" className={info ? 'is-active' : ''} title="照片信息" onClick={() => setInfo((x) => !x)}><Icon name="info" size={18} /></button>
            <button type="button" title="下载原图" onClick={download}><Icon name="download" size={18} /></button>
            {onDelete && <button type="button" title="删除照片" onClick={() => onDelete(p)}><Icon name="archive" size={18} /></button>}
            <button type="button" aria-label="下一张" onClick={() => onIndex((index + 1) % items.length)}><Icon name="arrow-right" size={18} /></button>
          </div>
        </div>
        {info && (
          <div className="lightbox-info">
            <div className="lightbox-info-head"><b>照片信息</b><span>{p.caption || p.file || ''}</span></div>
            <dl className="lightbox-info-grid">
              <div><dt>拍摄时间</dt><dd>{e.date || '未记录'}</dd></div>
              <div><dt>相机</dt><dd>{e.cam || '未记录'}</dd></div>
              <div><dt>坐标</dt><dd>{gps || '未记录'}</dd></div>
              <div><dt>文件</dt><dd>{p.file || '—'}</dd></div>
            </dl>
            {gps && onMap && <div className="lightbox-info-actions"><button type="button" onClick={onMap}><Icon name="map" size={14} /> 在地图里看</button></div>}
          </div>
        )}
      </div>
    </div>
  )
}
