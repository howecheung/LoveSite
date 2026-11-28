import { saveSettings } from '../core'

export type HomeSection = { order: string[]; hidden: string[] }
export type HomeLayout = { today: HomeSection; quick: HomeSection; todo: HomeSection }

export const TODAY_ORDER = ['checkin', 'anniversary', 'photos', 'guestbook', 'together'] as const
export const QUICK_ORDER = ['write', 'upload', 'wishes', 'games', 'anniversary', 'guestbook', 'tools', 'footprint'] as const
export const TODAY_VISIBLE = ['checkin', 'anniversary', 'photos']
export const QUICK_VISIBLE = ['write', 'upload', 'wishes', 'games']

export const TODAY_LABELS: Record<string, { t: string; sub: string }> = {
  checkin: { t: '今日打卡', sub: '今天的打卡进度' },
  anniversary: { t: '下一个日子', sub: '最近的纪念日' },
  photos: { t: '最近照片', sub: '相册里的新照片' },
  guestbook: { t: '今日留言', sub: '留言板的新话' },
  together: { t: '在一起', sub: '相爱的天数' },
}
export const QUICK_LABELS: Record<string, { t: string; sub: string }> = {
  write: { t: '写日常', sub: '记录今天' },
  upload: { t: '传照片', sub: '留住瞬间' },
  wishes: { t: '记约定', sub: '想一起做的事' },
  games: { t: '小游戏', sub: '双人同乐' },
  anniversary: { t: '纪念日', sub: '重要的日子' },
  guestbook: { t: '留言板', sub: '说点悄悄话' },
  tools: { t: '小工具', sub: '吃什么·去哪玩' },
  footprint: { t: '足迹', sub: '照片里的地方' },
}

export const DEFAULT_HOME_LAYOUT: HomeLayout = {
  today: { order: [...TODAY_ORDER], hidden: TODAY_ORDER.filter((x) => !TODAY_VISIBLE.includes(x)) },
  quick: { order: [...QUICK_ORDER], hidden: QUICK_ORDER.filter((x) => !QUICK_VISIBLE.includes(x)) },
  todo: { order: [], hidden: [] },
}

function parse(raw: any): any {
  if (!raw) return null
  if (typeof raw === 'string') { try { return JSON.parse(raw) } catch { return null } }
  return raw
}

function normSection(raw: any, defaults: readonly string[], known?: Set<string>): HomeSection {
  const src = raw && typeof raw === 'object' ? raw : {}
  const rawOrder = Array.isArray(src.order) ? src.order.filter((x: any) => typeof x === 'string') : []
  const base: string[] = known ? Array.from(known) : [...defaults]
  // 新功能自动补到末尾，避免升级后被永久隐藏
  const order: string[] = Array.from(new Set<string>([...rawOrder.filter((x: string) => base.includes(x)), ...base]))
  const hidden: string[] = Array.isArray(src.hidden)
    ? Array.from(new Set<string>(src.hidden.filter((x: any) => typeof x === 'string' && base.includes(x))))
    : []
  return { order, hidden }
}

export function resolveHomeLayout(raw: any, checkinIds: string[] = []): HomeLayout {
  const src = parse(raw) || {}
  return {
    today: normSection(src.today || DEFAULT_HOME_LAYOUT.today, TODAY_ORDER),
    quick: normSection(src.quick || DEFAULT_HOME_LAYOUT.quick, QUICK_ORDER),
    todo: normSection(src.todo, checkinIds, new Set(checkinIds)),
  }
}

export async function persistHomeLayout(next: HomeLayout) {
  await saveSettings({ homeLayout: next })
}

export function visibleIds(section: HomeSection): string[] {
  return section.order.filter((id) => !section.hidden.includes(id))
}

export function moveId(section: HomeSection, id: string, delta: number): HomeSection {
  const order = [...section.order]
  const i = order.indexOf(id)
  if (i < 0) return section
  const j = Math.max(0, Math.min(order.length - 1, i + delta))
  if (i === j) return section
  ;[order[i], order[j]] = [order[j], order[i]]
  return { ...section, order }
}

export function toggleId(section: HomeSection, id: string): HomeSection {
  const hidden = section.hidden.includes(id) ? section.hidden.filter((x) => x !== id) : [...section.hidden, id]
  return { ...section, hidden }
}
