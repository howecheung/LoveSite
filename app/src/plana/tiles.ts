// 全部功能卡片的定义与稀疏覆盖解析（数据存 settings.tiles）
export const TILES = [
  { k: 'album', ic: '🎬', t: '时光相册', s: '留住你我记忆', c: 'app-pink' },
  { k: 'diary', ic: '📔', t: '恋爱日常', s: '记录点滴时光', c: 'app-yellow' },
  { k: 'promise', ic: '📋', t: '爱情清单', s: '甜蜜约定', c: 'lime-green' },
  { k: 'tools', ic: '🧰', t: '小工具', s: '吃什么·去哪玩', c: 'app-orange' },
  { k: 'checkin', ic: '📌', t: '打卡计划', s: '坚持每日打卡', c: 'app-blue' },
  { k: 'message', ic: '💬', t: '祝福语', s: '写下祝福', c: 'app-teal' },
  { k: 'countdown', ic: '⏳', t: '倒计时', s: '重要的日子', c: 'brown' },
  { k: 'games', ic: '🎮', t: '小游戏', s: '双人同乐', c: 'app-teal' },
  { k: 'footprint', ic: '👣', t: '足迹地图', s: '照片里的地方', c: 'app-blue' },
  { k: 'about', ic: '👩‍❤️‍👨', t: '关于我们', s: '我们的故事', c: 'app-red' },
]
export function resolveTiles(stored: any): any[] {
  const base: Record<string, any> = {}
  TILES.forEach((t) => { base[t.k] = t })
  if (!Array.isArray(stored) || !stored.length) return TILES.map((t) => ({ ...t }))
  const http = (u: any) => typeof u === 'string' && /^https?:\/\//i.test(u)
  return stored.filter((e: any) => e && e.k).map((e: any) => {
    const b = base[e.k]
    if (b) return { ...b, ...(e.ic ? { ic: e.ic } : {}), ...(e.t ? { t: e.t } : {}), ...(e.s !== undefined && e.s !== '' ? { s: e.s } : {}), ...(http(e.url) ? { url: e.url } : {}) }
    if (!(e.t || e.ic)) return null
    return { ...e, url: http(e.url) ? e.url : undefined }
  }).filter(Boolean)
}
