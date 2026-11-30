import { fileURLToPath } from 'node:url'
import { createApp } from './app.ts'

const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url))
const port = Number(process.env.PORT ?? 3001)

const app = createApp({ storeFile: path('../data/user.json'), staticDir: path('../dist') })

// Listen on this computer only. The prototype has no sign-in.
app.listen(port, '127.0.0.1', (error) => {
  if (error) throw error
  console.log(`THEIA prototype server: http://127.0.0.1:${port}`)
})
