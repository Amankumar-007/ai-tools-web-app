'use client'

import { useEffect, useState } from 'react'
import { usePageRouter } from '@/components/PageTransition'
import { ArrowRight, Check, ChevronDown, CreditCard, Loader2, RefreshCcw, Timer, Zap } from 'lucide-react'
import { toast } from 'sonner'

import MainNavbar from '@/components/MainNavbar'
import { NewsletterSignup } from '@/components/growth/newsletter-signup'
import { gradientText, HeroPill, PageBackdrop, pageShell, SectionHeading, surface } from '@/components/ui/page-chrome'
import { startCheckout } from '@/lib/billing/checkout-client'
import { formatMoney, PLAN_RANK, type Currency, type Interval, type PaidPlanId, type PlanId } from '@/lib/billing/plans'
import { getSummary } from '@/lib/growth/client'
import { getCurrentUser, signOut, type User } from '@/lib/supabase'

export interface PlanCard {
  id: PlanId
  name: string
  tagline: string
  features: string[]
  prices?: { month: number; year: number }
}

const FAQ = [
  { q: 'What counts as an AI message?', a: 'Every question you send in TomatoAI Chat. Attachments are part of the message, not extra.' },
  { q: 'What is an AI tool run?', a: 'One run of an AI tool: resume analyzer, summarizer, prompt or roadmap generator, image tools, and the AI tools in Daily Tools. Calculators and other on-device tools are always free and unlimited.' },
  { q: 'When do my daily limits reset?', a: 'At midnight IST. Unused messages do not roll over.' },
  { q: 'What are bonus credits?', a: 'Extra messages or tool runs you earn by inviting friends and keeping a daily streak. They are used after your daily allowance and never expire.' },
  { q: 'Does it renew automatically?', a: 'No. Plans are prepaid for 30 days or a year and never charge you again by themselves, so there is nothing to cancel. Renew before it ends and the new period is added after the current one.' },
  { q: 'How do I pay?', a: 'Securely through Razorpay: UPI, cards, netbanking and wallets. We never see your card details.' },
  { q: 'What happens if I upgrade?', a: 'Pro to Premium starts Premium immediately. The unused days of Pro do not carry over, so upgrade near the end of a Pro period if you want to waste nothing.' },
  { q: 'Is there an API?', a: 'Not today. These plans are for using TomatoAI in the browser.' },
]

const dateFormat = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

export default function PricingClient({ plans, currency, billingReady }: { plans: PlanCard[]; currency: Currency; billingReady: boolean }) {
  const router = usePageRouter()
  const [user, setUser] = useState<User | null>(null)
  const [currentPlan, setCurrentPlan] = useState<PlanId | null>(null)
  const [endsAt, setEndsAt] = useState<number | null>(null)
  const [interval, setIntervalState] = useState<Interval>('year')
  const [busy, setBusy] = useState<PlanId | null>(null)

  async function refreshPlan() {
    const summary = await getSummary()
    setCurrentPlan(summary?.plan ?? null)
    setEndsAt(summary?.billing.endsAt ?? null)
  }

  useEffect(() => {
    getCurrentUser().then(async (u) => {
      setUser(u)
      if (u) await refreshPlan()
    })
  }, [])

  const handleSignOut = async () => { await signOut(); setUser(null); setCurrentPlan(null); setEndsAt(null); router.push('/') }
  const handleProtectedLink = (e: React.MouseEvent<HTMLAnchorElement | HTMLDivElement>, href: string) => {
    e.preventDefault()
    router.push(user ? href : `/login?redirect=${encodeURIComponent(href)}`)
  }

  async function choose(plan: PaidPlanId) {
    if (!billingReady) {
      document.getElementById('waitlist')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }
    if (!user) { router.push(`/login?redirect=${encodeURIComponent('/pricing')}`); return }
    setBusy(plan)
    try {
      const result = await startCheckout(plan, interval, (user as unknown as { email?: string }).email)
      switch (result.status) {
        case 'paid':
          toast.success('Payment successful. Your plan is active.')
          router.push('/account?checkout=success')
          return
        case 'pending':
          toast.info(result.message, { duration: 12000 })
          router.push('/account?checkout=pending')
          return
        case 'signed-out':
          router.push(`/login?redirect=${encodeURIComponent('/pricing')}`)
          return
        case 'cancelled':
          return
        default:
          toast.error(result.message)
      }
    } finally {
      setBusy(null)
    }
  }

  const yearlySaving = (card: PlanCard) => (card.prices ? Math.round(100 - (card.prices.year / (12 * card.prices.month)) * 100) : 0)

  function paidButton(card: PlanCard, featured: boolean) {
    const mine = currentPlan && currentPlan !== 'free' ? currentPlan : null
    const lower = mine !== null && PLAN_RANK[card.id] < PLAN_RANK[mine]
    const same = mine === card.id
    const upgrade = mine !== null && PLAN_RANK[card.id] > PLAN_RANK[mine]
    const label = !billingReady ? 'Join the waitlist' : same ? `Renew ${card.name}` : upgrade ? `Upgrade to ${card.name}` : `Get ${card.name}`
    const style = `flex w-full items-center justify-between rounded-xl px-5 py-3 text-sm font-semibold transition-all hover:opacity-90 disabled:opacity-60 ${featured ? 'bg-gradient-to-r from-orange-500 to-rose-500 text-white shadow-[0_10px_30px_-10px_rgb(249_115_22/0.6)]' : 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900'}`
    if (lower) {
      return <button type="button" disabled className="flex w-full items-center justify-between rounded-xl border border-zinc-200 px-5 py-3 text-sm font-medium opacity-60 dark:border-white/10">Included in your {mine === 'premium' ? 'Premium' : 'Pro'} plan</button>
    }
    return (
      <div>
        <button type="button" disabled={busy !== null} onClick={() => choose(card.id as PaidPlanId)} className={style}>
          {label}
          {busy === card.id ? <Loader2 size={16} className="animate-spin" /> : <ArrowRight size={16} />}
        </button>
        {same && endsAt && <p className="mt-2 text-center text-xs opacity-70">Active until {dateFormat.format(new Date(endsAt * 1000))}. Renewing adds time after that.</p>}
        {upgrade && <p className="mt-2 text-center text-xs opacity-70">Starts {card.name} now. Unused days of your current plan do not carry over.</p>}
      </div>
    )
  }

  const TRUST = [
    { icon: RefreshCcw, text: 'No auto-renew, nothing to cancel' },
    { icon: CreditCard, text: 'UPI, cards and netbanking via Razorpay' },
    { icon: Timer, text: 'Daily limits reset at midnight IST' },
  ]

  return (
    <div className={`${pageShell} flex flex-col`}>
      <MainNavbar user={user} onSignOut={handleSignOut} onProtectedLink={handleProtectedLink} />
      <PageBackdrop height={760} />

      <main className="relative z-10 flex-grow">
        <section className="mx-auto max-w-3xl px-5 pb-10 pt-32 text-center sm:pt-36">
          <HeroPill>Plans for every kind of use</HeroPill>
          <h1 className="mt-6 text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl md:text-6xl">
            Simple pricing. <span className={`${gradientText} sm:whitespace-nowrap`}>Start free.</span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-zinc-600 sm:text-lg dark:text-zinc-400">
            Chat with PDFs and images, run AI tools, and explore 400+ tools in the directory. Upgrade only when you need higher daily limits.
            Pay once for 30 days or a year: no auto-renew, no surprise charges.
          </p>

          <div role="group" aria-label="Billing period" className="mt-8 inline-flex rounded-2xl border border-zinc-200/80 bg-white/80 p-1 backdrop-blur dark:border-white/10 dark:bg-white/[0.04]">
            {(['month', 'year'] as const).map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={interval === value}
                onClick={() => setIntervalState(value)}
                className={`inline-flex items-center gap-2 rounded-xl px-5 py-2 text-sm font-medium transition-colors ${interval === value ? 'bg-zinc-900 text-white shadow-sm dark:bg-white dark:text-zinc-900' : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'}`}
              >
                {value === 'month' ? '30 days' : '1 year'}
                {value === 'year' && <span className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${interval === 'year' ? 'bg-emerald-500 text-white' : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'}`}>save {Math.max(...plans.map(yearlySaving))}%</span>}
              </button>
            ))}
          </div>
        </section>

        <section className="mx-auto grid max-w-6xl grid-cols-1 items-stretch gap-5 px-5 py-8 md:grid-cols-3">
          {plans.map((card) => {
            const featured = card.id === 'pro'
            const isCurrent = (currentPlan ?? 'free') === card.id
            const price = card.prices ? card.prices[interval] : 0
            return (
              <div
                key={card.id}
                className={`relative flex flex-col rounded-3xl p-7 sm:p-8 ${featured
                  ? 'border border-orange-500/40 bg-white shadow-[0_30px_80px_-40px_rgb(249_115_22/0.55)] ring-1 ring-orange-500/20 dark:bg-transparent dark:bg-gradient-to-b dark:from-orange-500/[0.09] dark:to-white/[0.02]'
                  : surface}`}
              >
                {featured && <span className="absolute -top-3 left-7 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-orange-500 to-rose-500 px-3 py-1 text-xs font-semibold text-white shadow-sm"><Zap className="h-3 w-3" aria-hidden /> Most popular</span>}
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-lg font-semibold">{card.name}</h2>
                  {isCurrent && user && <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">Current plan</span>}
                </div>
                <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">{card.tagline}</p>

                <div className="mt-6 flex items-baseline gap-1.5">
                  <span className="text-4xl font-semibold tracking-tight tabular-nums sm:text-5xl">{formatMoney(price, currency)}</span>
                  <span className="text-sm text-zinc-500 dark:text-zinc-400">{card.prices ? (interval === 'month' ? '/ 30 days' : '/ year') : 'forever'}</span>
                </div>
                <p className="mt-1 h-4 text-xs text-zinc-500 dark:text-zinc-400">
                  {card.prices && interval === 'year' ? `about ${formatMoney(Math.round(card.prices.year / 12 / 100) * 100, currency)} / month, paid once a year` : card.prices ? 'Paid once, lasts 30 days' : 'No card needed'}
                </p>

                <div className="my-6 h-px bg-zinc-200/80 dark:bg-white/[0.07]" />

                <ul className="mb-8 flex-grow space-y-3">
                  {card.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-3 text-sm text-zinc-700 dark:text-zinc-300">
                      <span className={`mt-0.5 grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full ${featured ? 'bg-orange-500 text-white' : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'}`}>
                        <Check className="h-3 w-3" strokeWidth={3} aria-hidden />
                      </span>
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>

                {card.id === 'free' ? (
                  <button
                    type="button"
                    onClick={() => router.push('/tomato-ai')}
                    className="flex w-full items-center justify-between rounded-xl border border-zinc-200 bg-white px-5 py-3 text-sm font-semibold transition-colors hover:border-zinc-300 hover:bg-zinc-50 dark:border-white/10 dark:bg-white/[0.03] dark:hover:border-white/20 dark:hover:bg-white/[0.06]"
                  >
                    {isCurrent ? 'Your current plan' : 'Start chatting free'} <ArrowRight size={16} />
                  </button>
                ) : (
                  paidButton(card, featured)
                )}
              </div>
            )
          })}
        </section>

        <ul className="mx-auto flex max-w-4xl flex-wrap items-center justify-center gap-x-6 gap-y-2 px-5 text-sm text-zinc-600 dark:text-zinc-400">
          {TRUST.map(({ icon: Icon, text }) => (
            <li key={text} className="inline-flex items-center gap-2"><Icon className="h-4 w-4 text-zinc-400" aria-hidden /> {text}</li>
          ))}
        </ul>
        <p className="mx-auto mt-4 max-w-2xl px-5 text-center text-xs text-zinc-500">
          Daily limits reset at midnight IST. Bonus credits never expire. Every plan uses the same automatic best-model routing; paid plans raise your limits, nothing else.
          Payments are processed by Razorpay.
        </p>

        {!billingReady && (
          <section id="waitlist" className="mx-auto mt-14 max-w-xl px-5">
            <div className={`${surface} p-7 sm:p-8`}>
              <NewsletterSignup
                source="pricing-waitlist"
                title="Paid plans open soon"
                blurb="Join the waitlist and we will email you the moment Pro and Premium are available."
              />
            </div>
          </section>
        )}

        <section className="mx-auto mt-24 max-w-3xl px-5 pb-24" aria-labelledby="pricing-faq">
          <SectionHeading center eyebrow="Questions" id="pricing-faq" title="Everything about plans" />
          <div className={`${surface} divide-y divide-zinc-200/80 dark:divide-white/[0.06]`}>
            {FAQ.map((item) => (
              <details key={item.q} className="group px-5 sm:px-6 [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-[15px] font-medium text-zinc-900 transition-colors hover:text-zinc-600 dark:text-white dark:hover:text-zinc-300">
                  {item.q}
                  <ChevronDown className="h-4 w-4 shrink-0 text-zinc-400 transition-transform duration-200 group-open:rotate-180" aria-hidden />
                </summary>
                <p className="-mt-1 pb-5 pr-8 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">{item.a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
    </div>
  )
}
