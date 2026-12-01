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

describe('routine history (WRS FR-14 and test T08)', () => {
  const record = (destination: unknown) =>
    fetch(`${base}/api/user/trips`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ destination }),
    })

  it('records nothing while tracking is off, even when asked to', async () => {
    const answer = await (await record('Room 40')).json()
    expect(answer.recorded).toBe(false)
    expect((await getUser()).trips).toEqual([])
  })

  it('records while on, and adds nothing after tracking is turned off', async () => {
    await put({ trackRoutines: true })
    expect((await (await record('Room 40')).json()).recorded).toBe(true)
    await put({ trackRoutines: false })
    await record('Room 140')
    expect((await getUser()).trips.map((t: { destination: string }) => t.destination)).toEqual(['Room 40'])
  })

  it('deletes the history on request', async () => {
    await put({ trackRoutines: true })
    await record('Room 40')
    await fetch(`${base}/api/user/trips`, { method: 'DELETE' })
    expect((await getUser()).trips).toEqual([])
  })

  it.each([[''], [42], ['x'.repeat(41)], [undefined]])('rejects the destination %j', async (destination) => {
    await put({ trackRoutines: true })
    expect((await record(destination)).status).toBe(400)
    expect((await getUser()).trips).toEqual([])
  })
})

describe('imported schedule (WRS FR-8)', () => {
  const importIt = (entries: unknown) =>
    fetch(`${base}/api/user/schedule`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entries }),
    })

  it('is not saved while tracking is off', async () => {
    expect((await (await importIt(['Room 40'])).json()).imported).toBe(false)
    expect((await getUser()).schedule).toEqual([])
  })

  it('is saved with tracking on and removed with the history', async () => {
    await put({ trackRoutines: true })
    await importIt(['Room 140', 'Room 240'])
    expect((await getUser()).schedule).toEqual(['Room 140', 'Room 240'])
    await fetch(`${base}/api/user/trips`, { method: 'DELETE' })
    expect((await getUser()).schedule).toEqual([])
  })

  it.each([[[]], ['Room 40'], [[42]], [Array(11).fill('Room 40')]])('rejects %j', async (entries) => {
    await put({ trackRoutines: true })
    expect((await importIt(entries)).status).toBe(400)
    expect((await getUser()).schedule).toEqual([])
  })
})
