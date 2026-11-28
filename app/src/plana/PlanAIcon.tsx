import type { CSSProperties } from 'react'

// Plan A 线性图标：从原型 symbol 提取，直接内联渲染，避免 <use> 的 currentColor 兼容问题
const ICONS: Record<string, string> = {
  "leaf-heart": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 20.2S5.2 15.8 5.2 10.9A4.2 4.2 0 0 1 12 7.8a4.2 4.2 0 0 1 6.8 3.1c0 4.9-6.8 9.3-6.8 9.3Z\"/><path d=\"M12 7.8c0-2 1.4-3.5 3.5-4.2\"/></g>",
  "home": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 10.8 12 4l8 6.8V20a1 1 0 0 1-1 1h-4.2v-6H9.2v6H5a1 1 0 0 1-1-1v-9.2Z\"/></g>",
  "book": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5 5.2A1.7 1.7 0 0 1 6.7 3.5H19v17H6.7A1.7 1.7 0 0 1 5 18.8V5.2Z\"/><path d=\"M5 17.6h14M8.5 7.5h7M8.5 11h5\"/></g>",
  "image": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3.5\" y=\"4.5\" width=\"17\" height=\"15\" rx=\"2.2\"/><circle cx=\"8.4\" cy=\"9.2\" r=\"1.4\"/><path d=\"m4.5 17 4.8-4.6 3.8 3.6 2.7-2.6 4.1 4.1\"/></g>",
  "list": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M9 6h11M9 12h11M9 18h11\"/><path d=\"m3.5 6 1.1 1.1L7 4.8M3.5 12l1.1 1.1L7 10.8M3.5 18l1.1 1.1L7 16.8\"/></g>",
  "calendar": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3.5\" y=\"5.2\" width=\"17\" height=\"15\" rx=\"2.2\"/><path d=\"M3.5 9.8h17M8 3.2v4M16 3.2v4\"/></g>",
  "check-circle": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"8.7\"/><path d=\"m8.2 12.1 2.5 2.5 5.1-5.2\"/></g>",
  "gamepad": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M7.4 8h9.2a4 4 0 0 1 3.8 5.2l-1 3a2.4 2.4 0 0 1-4.1 1L14 16h-4l-1.3 1.2a2.4 2.4 0 0 1-4.1-1l-1-3A4 4 0 0 1 7.4 8Z\"/><path d=\"M8.3 10.8v3.1M6.7 12.3h3.1M15.5 11.4h.01M17.5 13.4h.01\"/></g>",
  "map": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m3.5 6 5.2-2 6.6 2 5.2-2v14l-5.2 2-6.6-2-5.2 2V6Z\"/><path d=\"M8.7 4v14M15.3 6v14\"/></g>",
  "message": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M20.5 11.4a7.7 7.7 0 0 1-8 7.4 9 9 0 0 1-3.1-.5L5 20l1.2-3.3a7.2 7.2 0 0 1-1.7-4.7 7.7 7.7 0 0 1 8-7.4 7.7 7.7 0 0 1 8 6.8Z\"/><path d=\"M8.4 11.5h.01M12 11.5h.01M15.6 11.5h.01\"/></g>",
  "tool": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m14.2 6.1 3.7 3.7M5.2 18.8l7.1-7.1M5 19l-1.3 1.3M17.8 4.2l2.2-2.2 2 2-2.2 2.2M13 8.2l2.8 2.8\"/><circle cx=\"10.4\" cy=\"13.6\" r=\"1.4\"/></g>",
  "info": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"8.7\"/><path d=\"M12 10.9v5.2M12 7.9h.01\"/></g>",
  "search": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"10.8\" cy=\"10.8\" r=\"6.4\"/><path d=\"m15.6 15.6 4.4 4.4\"/></g>",
  "bell": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M6 9.2a6 6 0 0 1 12 0c0 4.8 2 5.8 2 5.8H4s2-1 2-5.8Z\"/><path d=\"M10 19a2 2 0 0 0 4 0\"/></g>",
  "more": "<g fill=\"currentColor\"><circle cx=\"5.5\" cy=\"12\" r=\"1.3\"/><circle cx=\"12\" cy=\"12\" r=\"1.3\"/><circle cx=\"18.5\" cy=\"12\" r=\"1.3\"/></g>",
  "plus": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\"><path d=\"M12 5v14M5 12h14\"/></g>",
  "close": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\"><path d=\"m6 6 12 12M18 6 6 18\"/></g>",
  "chevron": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m9 5 7 7-7 7\"/></g>",
  "arrow-left": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M19 12H5M11 6l-6 6 6 6\"/></g>",
  "arrow-right": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5 12h14M13 6l6 6-6 6\"/></g>",
  "heart": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M20.8 6.7a5 5 0 0 0-7.1 0L12 8.4l-1.7-1.7a5 5 0 0 0-7.1 7.1L12 21l8.8-7.2a5 5 0 0 0 0-7.1Z\"/></g>",
  "heart-fill": "<path fill=\"currentColor\" d=\"M20.8 6.7a5 5 0 0 0-7.1 0L12 8.4l-1.7-1.7a5 5 0 0 0-7.1 7.1L12 21l8.8-7.2a5 5 0 0 0 0-7.1Z\"/>",
  "lock": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"5\" y=\"10\" width=\"14\" height=\"10.5\" rx=\"2.2\"/><path d=\"M8 10V7.2a4 4 0 0 1 8 0V10M12 14v2.8\"/></g>",
  "settings": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"3\"/><path d=\"M12 2.8v2.4M12 18.8v2.4M21.2 12h-2.4M5.2 12H2.8M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7M18.5 18.5l-1.7-1.7M7.2 7.2 5.5 5.5\"/></g>",
  "check": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m5 12.5 4.3 4.3L19 7\"/></g>",
  "grid": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linejoin=\"round\"><rect x=\"3.7\" y=\"3.7\" width=\"6.4\" height=\"6.4\" rx=\"1.4\"/><rect x=\"13.9\" y=\"3.7\" width=\"6.4\" height=\"6.4\" rx=\"1.4\"/><rect x=\"3.7\" y=\"13.9\" width=\"6.4\" height=\"6.4\" rx=\"1.4\"/><rect x=\"13.9\" y=\"13.9\" width=\"6.4\" height=\"6.4\" rx=\"1.4\"/></g>",
  "write": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m4 20 4.2-1 10.5-10.5a2.1 2.1 0 0 0-3-3L5.2 16 4 20Z\"/><path d=\"m13.8 6.6 3 3\"/></g>",
  "camera": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 8.2h3.1L8.8 5.8h6.4l1.7 2.4H20v10.6H4V8.2Z\"/><circle cx=\"12\" cy=\"13.2\" r=\"3.1\"/></g>",
  "archive": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 7.5h16V20H4V7.5ZM3.2 4h17.6v3.5H3.2V4Z\"/><path d=\"M9.5 12h5\"/></g>",
  "download": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 3.5v11M7.5 10l4.5 4.5 4.5-4.5M4 16.5v3.2h16v-3.2\"/></g>",
  "signal": "<g fill=\"currentColor\"><rect x=\"1.5\" y=\"9\" width=\"2\" height=\"4\" rx=\".6\"/><rect x=\"5\" y=\"6.5\" width=\"2\" height=\"6.5\" rx=\".6\"/><rect x=\"8.5\" y=\"4\" width=\"2\" height=\"9\" rx=\".6\"/><rect x=\"12\" y=\"1.5\" width=\"2\" height=\"11.5\" rx=\".6\"/></g>",
  "wifi": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.2\" stroke-linecap=\"round\"><path d=\"M2 6.3a8.5 8.5 0 0 1 12 0M4.3 8.7a5.2 5.2 0 0 1 7.4 0M6.5 11.1a2.4 2.4 0 0 1 3 0\"/><circle cx=\"8\" cy=\"13\" r=\".8\" fill=\"currentColor\" stroke=\"none\"/></g>",
  "battery": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.2\"><rect x=\"1.5\" y=\"4.2\" width=\"11.2\" height=\"7.6\" rx=\"1.5\"/><rect x=\"3.2\" y=\"5.9\" width=\"7.8\" height=\"4.2\" rx=\".8\" fill=\"currentColor\" stroke=\"none\"/><path d=\"M14.3 6.6v2.8\" stroke-linecap=\"round\"/></g>"
}

export function Icon({ name, size = 18, className = 'icon', style, label }: {
  name: string
  size?: number
  className?: string
  style?: CSSProperties
  label?: string
}) {
  const html = ICONS[name]
  if (!html) return <span className={className} style={{ width: size, height: size, ...style }} aria-hidden="true">{name}</span>
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24"
      style={style} aria-hidden={label ? undefined : true} role={label ? 'img' : undefined} aria-label={label}
      dangerouslySetInnerHTML={{ __html: html }} />
  )
}
