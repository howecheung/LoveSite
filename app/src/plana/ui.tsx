import type { ButtonHTMLAttributes, HTMLAttributes, InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from 'react'
import { pb } from '../core'
import { Icon } from './PlanAIcon'

export function Card({ children, className = '', color, hoverable, ...rest }: { children?: ReactNode; className?: string; color?: any; hoverable?: any } & HTMLAttributes<HTMLDivElement>) {
  return <div className={'card ' + className} {...rest}>{children}</div>
}

export function Title(props: { children?: ReactNode; className?: string; size?: any; variant?: any; color?: any }) {
  return <div className={'pa-title ' + (props.className || '')}>{props.children}</div>
}

type BtnProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type'> & {
  type?: 'default' | 'primary' | 'text'
  size?: 'small' | 'middle'
  ghost?: boolean
  danger?: boolean
  block?: boolean
  loading?: boolean
}
export function Button({ type = 'default', size, ghost, danger, block, loading, disabled, className = '', children, ...rest }: BtnProps) {
  const cls = ['btn', type === 'primary' ? 'primary' : '', type === 'text' ? 'text-btn' : '', size === 'small' ? 'sm' : '', ghost ? 'ghost' : '', danger ? 'danger' : '', block ? 'block' : '', className].filter(Boolean).join(' ')
  return <button type="button" className={cls} disabled={disabled || loading} {...rest}>{loading ? '…' : children}</button>
}

export function Tag({ children, className = '', color, size, ...rest }: { children?: ReactNode; className?: string; color?: any; size?: any } & HTMLAttributes<HTMLSpanElement>) {
  return <span className={'mood ' + className} {...rest}>{children}</span>
}

export function Input({ className = '', ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={'input ' + className} {...rest} />
}

export function Textarea({ className = '', ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={'textarea ' + className} {...rest} />
}

export function Divider({ className = '' }: { className?: string }) {
  return <div className={'pa-divider ' + className} />
}

export function SectionHead({ title, meta, actions }: { title: ReactNode; meta?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="section-head">
      <h2>{title}</h2>
      {actions ? <div className="section-actions">{actions}</div> : meta ? <span className="meta">{meta}</span> : null}
    </div>
  )
}

export function Avatar({ rec, size = 34, fallback = 'heart', className = '' }: { rec?: any; size?: number; fallback?: string; className?: string }) {
  const url = rec?.avatar ? pb.files.getURL(rec, rec.avatar, { thumb: `${size}x${size}` }) : ''
  const chars = Array.from(String(rec?.nickName || rec?.username || '')); const name = chars[chars.length - 1] || ''
  return (
    <span className={'avatar ' + className} style={{ width: size, height: size, fontSize: Math.max(11, Math.round(size * .34)) }}>
      {url ? <img src={url} alt="" loading="lazy" /> : name || <Icon name={fallback} size={Math.round(size * .5)} />}
    </span>
  )
}

export function Progress({ value, className = '' }: { value: number; className?: string }) {
  return <div className={'progress-track ' + className}><i style={{ width: `${Math.max(0, Math.min(100, value))}%` }} /></div>
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="pa-empty">{children}</div>
}

export function Chevron() {
  return <Icon name="chevron" size={15} className="pa-chevron" />
}
