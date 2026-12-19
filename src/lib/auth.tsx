import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase, type Profile } from './supabase'

type AuthState = {
  loading: boolean
  session: Session | null
  profile: Profile | null
  refreshProfile: () => Promise<void>
  signIn: (name: string, password: string) => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true)
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)

  const loadProfile = useCallback(async (s: Session | null) => {
    if (!s) {
      setProfile(null)
      return
    }
    const { data } = await supabase.from('profiles').select('*').eq('id', s.user.id).single()
    const p = (data as Profile | null) ?? null
    if (!p || p.status !== 'approved') {
      // Nicht (mehr) freigegeben: abmelden
      await supabase.auth.signOut()
      setSession(null)
      setProfile(null)
      return
    }
    setProfile(p)
  }, [])

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session)
      await loadProfile(data.session)
      setLoading(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s)
      // Profil außerhalb des Callbacks laden (Supabase-Empfehlung)
      setTimeout(() => void loadProfile(s), 0)
    })
    return () => sub.subscription.unsubscribe()
  }, [loadProfile])

  const signIn = async (name: string, password: string) => {
    const { data, error } = await supabase.rpc('login_lookup', { p_name: name })
    if (error) throw new Error('Verbindung zum Server fehlgeschlagen.')
    const row = (data as { status: string; login_email: string | null }[])[0]
    if (!row) throw new Error('Name oder Passwort ist falsch.')
    if (row.status === 'pending') {
      throw new Error('Deine Registrierung wurde noch nicht freigegeben.')
    }
    if (row.status !== 'approved' || !row.login_email) {
      throw new Error('Dieser Account ist deaktiviert.')
    }
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: row.login_email,
      password,
    })
    if (signInError) throw new Error('Name oder Passwort ist falsch.')
  }

  const signOut = async () => {
    await supabase.auth.signOut()
  }

  return (
    <AuthContext.Provider
      value={{
        loading,
        session,
        profile,
        refreshProfile: () => loadProfile(session),
        signIn,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth außerhalb von AuthProvider')
  return ctx
}
