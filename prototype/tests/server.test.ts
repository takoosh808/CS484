import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import type { Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createApp } from '../server/app.ts'
import { defaultUser } from '../src/data/user.ts'

let folder: string
let server: Server
let base: string

beforeEach(async () => {
  folder = mkdtempSync(join(tmpdir(), 'theia-'))
  const app = createApp({ storeFile: join(folder, 'user.json') })
  server = await new Promise((resolve) => {
    const listening: Server = app.listen(0, '127.0.0.1', () => resolve(listening))
  })
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})

afterEach(() => {
  server.close()
  rmSync(folder, { recursive: true, force: true })
})

const put = (body: unknown) =>
  fetch(`${base}/api/user/preferences`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
const getUser = async () => (await fetch(`${base}/api/user`)).json()

describe('test user API', () => {
  it('starts with location sharing and routine tracking off', async () => {
    const user = await getUser()
    expect(user.preferences).toMatchObject({ shareLocation: false, trackRoutines: false })
  })

  it('saves a valid change', async () => {
    expect((await put({ volume: 1 })).status).toBe(200)
    expect((await getUser()).preferences.volume).toBe(1)
  })

  it.each([[{ volume: 4 }], [{ shareLocation: 'yes' }], [{ admin: true }], [{ toString: 'x' }], [['volume']]])(
    'rejects %j and saves nothing',
    async (body) => {
      expect((await put(body)).status).toBe(400)
      expect(await getUser()).toEqual(defaultUser())
    },
  )

  it('resets to the defaults', async () => {
    await put({ shareLocation: true })
    await fetch(`${base}/api/reset`, { method: 'POST' })
    expect(await getUser()).toEqual(defaultUser())
  })

  it('falls back to safe defaults if the saved file is damaged', async () => {
    writeFileSync(join(folder, 'user.json'), '{not json')
    expect(await getUser()).toEqual(defaultUser())
  })
})
