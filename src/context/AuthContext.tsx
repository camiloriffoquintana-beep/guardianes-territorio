import { useEffect, useState, type ReactNode } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { supabase } from '../services/supabase/client'
import { signIn, signUp, signOut, sendMagicLink } from '../services/supabase/auth'
import { db } from '../services/offline/db'
import { AuthContext } from './auth-context'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [apodo, setApodoState] = useState<string | null>(null)
  const [isIdentityLoading, setIsIdentityLoading] = useState(true)

  // Load Supabase session
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      setUser(session?.user ?? null)
      setIsLoading(false)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setSession(session)
        setUser(session?.user ?? null)
      }
    )

    return () => subscription.unsubscribe()
  }, [])

  // Load apodo from Dexie settings
  useEffect(() => {
    db.settings.get('apodo').then((record) => {
      setApodoState(record?.value ?? null)
      setIsIdentityLoading(false)
    }).catch(() => {
      setIsIdentityLoading(false)
    })
  }, [])

  const handleSetApodo = async (name: string) => {
    await db.settings.put({ key: 'apodo', value: name })
    setApodoState(name)
  }

  const handleSignIn = async (email: string, password: string) => {
    const { user: signedInUser, error } = await signIn(email, password)
    if (signedInUser) {
      setUser(signedInUser)
    }
    return { error }
  }

  const handleSignUp = async (email: string, password: string, username?: string) => {
    const { user: newUser, error } = await signUp(email, password, username)
    if (newUser) {
      setUser(newUser)
    }
    return { error }
  }

  const handleSignOut = async () => {
    const { error } = await signOut()
    if (!error) {
      setUser(null)
      setSession(null)
    }
    return { error }
  }

  const handleSendMagicLink = async (email: string) => {
    return sendMagicLink(email)
  }

  const isAuthenticated = !!user
  const isAnonymous = !isAuthenticated && apodo !== null

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        isLoading,
        isAuthenticated,
        apodo,
        setApodo: handleSetApodo,
        isAnonymous,
        isIdentityLoading,
        signIn: handleSignIn,
        signUp: handleSignUp,
        signOut: handleSignOut,
        sendMagicLink: handleSendMagicLink
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
