import { useCallback, useEffect, useMemo, useState } from 'react'
import { api, onSessionExpired, tokens } from '../api/client'
import { AuthContext } from './authContext'

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(() => Boolean(tokens.access()))
  const [startupError, setStartupError] = useState('')

  const logout = useCallback(() => {
    tokens.clear()
    setUser(null)
  }, [])

  const loadUser = useCallback(async () => {
    const { data } = await api.get('/auth/me/')
    setUser(data)
    return data
  }, [])

  useEffect(() => {
    onSessionExpired(() => setUser(null))
    return () => onSessionExpired(null)
  }, [])

  useEffect(() => {
    if (!tokens.access()) return undefined
    let active = true
    api
      .get('/auth/me/')
      .then(({ data }) => {
        if (active) setUser(data)
      })
      .catch((error) => {
        if (active && !error.response) {
          setStartupError('Cannot reach the server. Make sure Django is running, then refresh this page.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const login = useCallback(
    async (username, password) => {
      const { data } = await api.post('/auth/login/', { username, password })
      tokens.set(data)
      setStartupError('')
      try {
        return await loadUser()
      } catch (error) {
        tokens.clear()
        throw error
      }
    },
    [loadUser],
  )

  const signup = useCallback(
    async (payload) => {
      await api.post('/auth/signup/', payload)
      return login(payload.username, payload.password)
    },
    [login],
  )

  const value = useMemo(
    () => ({ user, loading, startupError, login, signup, logout }),
    [user, loading, startupError, login, signup, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
