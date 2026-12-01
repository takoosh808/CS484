import type { Preferences, User } from './data/user.ts'

async function request<T = User>(path: string, init: RequestInit = {}): Promise<T> {
  // A request that never answers must end as "not confirmed".
  const response = await fetch(path, { signal: AbortSignal.timeout(5000), ...init })
  if (!response.ok) throw new Error(`${path} returned ${response.status}`)
  return response.json() as Promise<T>
}

const json = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
})

export const getUser = () => request('/api/user')
export const resetUser = () => request('/api/reset', { method: 'POST' })
export const savePreferences = (preferences: Preferences) =>
  request('/api/user/preferences', json('PUT', preferences))
export const recordTrip = (destination: string) =>
  request<{ recorded: boolean; user: User }>('/api/user/trips', json('POST', { destination }))
export const savePlace = (place: string) => request('/api/user/places', json('POST', { place }))
export const forgetPlaces = () => request('/api/user/places', { method: 'DELETE' })
export const deleteTrips = () => request('/api/user/trips', { method: 'DELETE' })
export const importSchedule = (entries: string[]) =>
  request<{ imported: boolean; user: User }>('/api/user/schedule', json('PUT', { entries }))
