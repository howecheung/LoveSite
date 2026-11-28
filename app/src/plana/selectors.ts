import { pb } from '../core'
import { daysSince, fmtDT, nextOccur, today } from '../shared'
import { nextOccurLunar } from '../utils'
import { lmdText } from '../shared'

export const isPrivateLocked = (d: any, data: any, unlocked: boolean) =>
  !!d?.private && !!data?.setting?.lockOn && !unlocked

export const visibleDiaries = (data: any, unlocked: boolean) =>
  (data?.diaries || []).filter((d: any) => !isPrivateLocked(d, data, unlocked))

export const mine = (who: string, me: any) => {
  const id = me?.id
  const name = me?.nickName || me?.username || ''
  return !!who && (who === id || who === name)
}

export const checkinToday = (data: any, me: any) => {
  const t = today()
  const plans = data?.checkins || []
  const recs = (data?.ckrecords || []).filter((r: any) => r.day === t && mine(r.who, me))
  const done = plans.filter((p: any) => recs.some((r: any) => r.plan === p.id))
  return { plans, recs, done, total: plans.length, count: done.length, pct: plans.length ? Math.round(done.length / plans.length * 100) : 0, day: t }
}

export const checkinRecordFor = (data: any, me: any, planId: string, day = today()) =>
  (data?.ckrecords || []).find((r: any) => r.plan === planId && r.day === day && mine(r.who, me))

export const checkinStreak = (data: any, me: any) => {
  const days = new Set((data?.ckrecords || []).filter((r: any) => mine(r.who, me)).map((r: any) => r.day))
  let n = 0
  const d = new Date()
  for (;;) {
    const z = (x: number) => String(x).padStart(2, '0')
    const key = `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`
    if (!days.has(key)) break
    n++
    d.setDate(d.getDate() - 1)
  }
  return n
}

export const upcomingMoments = (data: any) => (data?.moments || [])
  .map((m: any) => {
    let n = NaN
    try { n = m.lunar && m.lunarMD ? nextOccurLunar(m.lunarMD, m.yearly) : nextOccur(m.day, m.yearly) } catch { n = NaN }
    return { m, n }
  })
  .filter((x: any) => Number.isFinite(x.n) && x.n >= 0)
  .sort((a: any, b: any) => a.n - b.n)

export const momentLabel = (m: any) =>
  m?.lunar && m?.lunarMD ? `农历${lmdText(m.lunarMD)}` : String(m?.day || '').slice(0, 10)

export const allAlbumPhotos = (data: any) => (data?.albums || []).flatMap((a: any) =>
  (a.photos || []).map((f: string) => ({
    key: `${a.id}:${f}`, album: a, albumId: a.id, file: f, url: pb.files.getURL(a, f),
    thumb: pb.files.getURL(a, f, { thumb: '480x480' }), exif: (() => {
      try { return (JSON.parse(a.exifs || '{}') || {})[f] || null } catch { return null }
    })(),
  }))
)

export const photoCount = (data: any) => (data?.albums || []).reduce((n: number, a: any) => n + (a.photos || []).length, 0)

export const recentPhotos = (data: any, limit = 6) => allAlbumPhotos(data).slice(0, limit)

export const homeStats = (data: any, unlocked: boolean) => {
  const diaries = visibleDiaries(data, unlocked)
  const doneWishes = (data?.wishes || []).filter((w: any) => w.done).length
  return {
    days: data?.setting ? daysSince(data.setting.startDate) : 0,
    diaries: diaries.length,
    photos: photoCount(data),
    wishes: `${doneWishes}/${(data?.wishes || []).length}`,
    wishesDone: doneWishes,
    wishesTotal: (data?.wishes || []).length,
    messages: (data?.messages || []).length,
    albums: (data?.albums || []).length,
  }
}

export const latestDiary = (data: any, unlocked: boolean) => visibleDiaries(data, unlocked).slice(0, 2)

export const commentsFor = (data: any, diaryId: string) =>
  (data?.comments || []).filter((c: any) => c.diary === diaryId).sort((a: any, b: any) => String(a.created).localeCompare(String(b.created)))

export const fmtMeta = (iso: string) => fmtDT(iso)
