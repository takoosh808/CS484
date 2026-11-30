import { existsSync } from 'node:fs'
import express from 'express'
import { createStore, invalidFields } from './store.ts'

export function createApp(options: { storeFile: string; staticDir?: string }) {
  const store = createStore(options.storeFile)
  const app = express()
  app.use(express.json({ limit: '10kb' }))

  app.get('/api/user', (_req, res) => {
    res.json(store.read())
  })

  app.put('/api/user/preferences', (req, res) => {
    const patch: unknown = req.body
    if (typeof patch !== 'object' || patch === null || Array.isArray(patch)) {
      res.status(400).json({ error: 'Send a JSON object of preferences.' })
      return
    }
    const bad = invalidFields(patch)
    if (bad.length) {
      res.status(400).json({ error: `Invalid preferences: ${bad.join(', ')}` })
      return
    }
    res.json(store.update(patch))
  })

  app.post('/api/reset', (_req, res) => {
    res.json(store.reset())
  })

  if (options.staticDir && existsSync(options.staticDir)) app.use(express.static(options.staticDir))
  return app
}
