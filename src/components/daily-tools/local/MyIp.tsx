'use client'

import { useEffect, useState } from 'react'
import { RefreshCw } from 'lucide-react'

import { Card, CopyButton, Note, Stat } from '../ui'

interface IpInfo { ip: string | null; version: 4 | 6 | null; country: string | null; region: string | null; city: string | null; timezone: string | null }
interface Device { browser: string; os: string; screen: string; language: string; timezone: string; cookies: boolean; online: boolean; cores: string; memory: string; connection: string }

const countryName = (code: string | null) => {
  if (!code) return null
  try { return new Intl.DisplayNames(['en'], { type: 'region' }).of(code) ?? code } catch { return code }
}

function readDevice(): Device {
  const ua = navigator.userAgent
  const browser = /Edg\//.test(ua) ? 'Microsoft Edge' : /OPR\//.test(ua) ? 'Opera' : /SamsungBrowser/.test(ua) ? 'Samsung Internet' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Unknown'
  const os = /Windows NT/.test(ua) ? 'Windows' : /Android/.test(ua) ? 'Android' : /iPhone|iPad|iPod/.test(ua) ? 'iOS / iPadOS' : /Mac OS X/.test(ua) ? 'macOS' : /CrOS/.test(ua) ? 'ChromeOS' : /Linux/.test(ua) ? 'Linux' : 'Unknown'
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { effectiveType?: string; downlink?: number } }
  return {
    browser, os,
    screen: `${window.screen.width} × ${window.screen.height} (${window.devicePixelRatio}x)`,
    language: navigator.language,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    cookies: navigator.cookieEnabled,
    online: navigator.onLine,
    cores: navigator.hardwareConcurrency ? String(navigator.hardwareConcurrency) : 'Hidden',
    memory: nav.deviceMemory ? `${nav.deviceMemory} GB or more` : 'Hidden',
    connection: nav.connection?.effectiveType ? `${nav.connection.effectiveType.toUpperCase()}${nav.connection.downlink ? `, about ${nav.connection.downlink} Mbps` : ''}` : 'Hidden',
  }
}

export default function MyIp() {
  const [info, setInfo] = useState<IpInfo | null>(null)
  const [error, setError] = useState(false)
  const [device, setDevice] = useState<Device | null>(null)
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true); setError(false)
    try {
      const res = await fetch('/api/my-ip', { cache: 'no-store' })
      if (!res.ok) throw new Error()
      setInfo(await res.json())
    } catch { setError(true) } finally { setLoading(false) }
  }
  useEffect(() => { void load(); setDevice(readDevice()) }, [])

  const place = info ? [info.city, info.region && info.region !== info.city ? info.region : null, countryName(info.country)].filter(Boolean).join(', ') : ''
  const tzMismatch = info?.timezone && device && info.timezone !== device.timezone

  return (
    <div className="space-y-6">
      <Card>
        <p className="text-sm font-medium uppercase tracking-wide text-zinc-500">Your public IP address</p>
        <p className="mt-2 break-all font-mono text-3xl font-semibold sm:text-5xl" aria-live="polite">{loading ? '…' : info?.ip ?? (error ? 'Could not check' : 'Not available here')}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {info?.ip && <CopyButton text={info.ip} label="Copy IP" />}
          <button type="button" onClick={() => void load()} className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 px-3.5 py-1.5 text-sm font-medium dark:border-zinc-700"><RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Check again</button>
        </div>
      </Card>
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="IP version" value={info?.version ? `IPv${info.version}` : '-'} sub={info?.version === 6 ? 'Your network supports IPv6' : info?.version === 4 ? 'Most Indian broadband still uses IPv4' : undefined} />
        <Stat label="Approximate location" value={place || '-'} sub="City-level guess from your IP, often your ISP's hub" />
        <Stat label="IP time zone" value={info?.timezone ?? '-'} sub={tzMismatch ? `Your device says ${device?.timezone}: a VPN or proxy may be on` : undefined} tone={tzMismatch ? 'warn' : 'default'} />
      </div>
      {device && (
        <Card title="Your browser and device">
          <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            {([['Browser', device.browser], ['Operating system', device.os], ['Screen', device.screen], ['Language', device.language], ['Device time zone', device.timezone], ['Cookies', device.cookies ? 'Enabled' : 'Blocked'], ['CPU cores', device.cores], ['Memory', device.memory], ['Connection', device.connection], ['Status', device.online ? 'Online' : 'Offline']] as Array<[string, string]>).map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3 border-b border-zinc-100 py-1.5 dark:border-zinc-800/60"><dt className="text-zinc-500">{k}</dt><dd className="text-right font-medium">{v}</dd></div>
            ))}
          </dl>
        </Card>
      )}
      <Note>This is the address websites see when you visit them. It belongs to your internet provider (or VPN), not to your device, and on mobile data it often changes. The location is a rough guess and never your street address. This page does not keep a record of your IP or location.</Note>
    </div>
  )
}
