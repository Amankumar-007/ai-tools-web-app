'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import MainNavbar from '@/components/MainNavbar'
import { getCurrentUser, signOut, type User } from '@/lib/supabase'
import { supabase } from '@/lib/supabase-browser'

/** The site navbar, wired to the signed-in member. */
export default function CommunityNavbar() {
  const router = useRouter()
  const [user, setUser] = useState<User | null>(null)
  useEffect(() => {
    void getCurrentUser().then(setUser)
    const { data } = supabase.auth.onAuthStateChange(() => { void getCurrentUser().then(setUser) })
    return () => data.subscription.unsubscribe()
  }, [])
  return (
    <MainNavbar
      user={user}
      onSignOut={async () => { await signOut(); setUser(null); router.refresh() }}
      onProtectedLink={(e, href) => { e.preventDefault(); router.push(user ? href : `/login?redirect=${encodeURIComponent(href)}`) }}
    />
  )
}
