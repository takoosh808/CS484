import { existsSync } from 'node:fs'
import express from 'express'
import { createStore, invalidFields, isDestination, isSchedule } from './store.ts'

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

  app.post('/api/user/trips', (req, res) => {
    const destination: unknown = req.body?.destination
    if (!isDestination(destination)) {
      res.status(400).json({ error: 'Send a destination of 1 to 40 characters.' })
      return
    }
    res.json(store.recordTrip(destination))
  })

  app.put('/api/user/schedule', (req, res) => {
    const entries: unknown = req.body?.entries
    if (!isSchedule(entries)) {
      res.status(400).json({ error: 'Send 1 to 10 destinations of 1 to 40 characters.' })
      return
    }
    res.json(store.importSchedule(entries))
  })

  app.delete('/api/user/trips', (_req, res) => {
    res.json(store.deleteTrips())
  })

  app.post('/api/user/places', (req, res) => {
    const place: unknown = req.body?.place
    if (!isDestination(place)) {
      res.status(400).json({ error: 'Send a place of 1 to 40 characters.' })
      return
    }
    res.json(store.savePlace(place))
  })

  app.delete('/api/user/places', (_req, res) => {
    res.json(store.forgetPlaces())
  })

  app.post('/api/reset', (_req, res) => {
    res.json(store.reset())
  })

  if (options.staticDir && existsSync(options.staticDir)) app.use(express.static(options.staticDir))
  return app
}
