import type { ReactNode } from 'react'

/**
 * One small engine renders most of the newer Daily Tools: a tool is a list of fields plus a pure `run` function that
 * turns the field values into an output (numbers, text to copy, files to download, a live preview). Everything runs in
 * the browser; a tool that needs the network says so in its own `run`.
 */

export type Values = Record<string, any>

export type Option = string | { value: string; label: string }

export interface FieldSpec {
  id: string
  label: string
  kind: 'text' | 'textarea' | 'number' | 'select' | 'segmented' | 'checkbox' | 'date' | 'datetime-local' | 'time' | 'color' | 'range' | 'file'
  default?: string | boolean
  options?: Option[]
  placeholder?: string
  hint?: ReactNode
  rows?: number
  min?: number
  max?: number
  step?: number
  prefix?: string
  suffix?: string
  /** Monospace input (code, data). */
  mono?: boolean
  /** Spans both columns of the form grid. Text areas, files and segmented controls always do. */
  wide?: boolean
  /** file fields */
  accept?: string
  maxMB?: number
  /** Show this field only when this returns true. */
  show?: (v: Values) => boolean
}

export interface OutBlock {
  label: string
  text: string
  /** Offer a download of the text with this file name. */
  filename?: string
  mime?: string
  mono?: boolean
  rows?: number
}

export interface OutFile { label: string; blob: Blob; filename: string }

export interface OutStat { label: string; value: ReactNode; sub?: ReactNode; tone?: 'default' | 'good' | 'warn' | 'bad' }

export interface Output {
  error?: string
  stats?: OutStat[]
  blocks?: OutBlock[]
  files?: OutFile[]
  /** Object URLs made by run(); the engine revokes them when the output is replaced. */
  images?: Array<{ url: string; alt: string; caption?: string; checker?: boolean }>
  table?: { head: string[]; rows: Array<Array<string | number>> }
  /** Free-form preview (SERP snippet, gradient, tree...). */
  view?: ReactNode
  note?: ReactNode
}

export interface ToolDef {
  fields: FieldSpec[]
  run: (v: Values) => Output | null | Promise<Output | null>
  /** Recompute on every change (default). False: a button runs it (files, network, slow work). */
  live?: boolean
  action?: string
  example?: Values
  /** Fields whose values the swap button exchanges (two-way converters). */
  swap?: [string, string]
  /** Shown above the form. */
  intro?: ReactNode
  /** Grid columns for the form on wide screens (default 2). */
  columns?: 1 | 2 | 3
}
