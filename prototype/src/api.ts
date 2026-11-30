import type { User } from './data/user.ts'

async function request(path: string, init?: RequestInit): Promise<User> {
  const response = await fetch(path, init)
  if (!response.ok) throw new Error(`${path} returned ${response.status}`)
  return response.json() as Promise<User>
}

export const getUser = () => request('/api/user')
export const resetUser = () => request('/api/reset', { method: 'POST' })
