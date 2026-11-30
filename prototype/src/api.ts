import type { Preferences, User } from './data/user.ts'

async function request(path: string, init?: RequestInit): Promise<User> {
  const response = await fetch(path, init)
  if (!response.ok) throw new Error(`${path} returned ${response.status}`)
  return response.json() as Promise<User>
}

export const getUser = () => request('/api/user')
export const resetUser = () => request('/api/reset', { method: 'POST' })
export const savePreferences = (preferences: Preferences) =>
  request('/api/user/preferences', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(preferences),
    // A save that never answers must end as "not confirmed".
    signal: AbortSignal.timeout(5000),
  })
