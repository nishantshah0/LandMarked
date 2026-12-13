// Run the existing read-only specimen mode against a fresh copy of the
// Toronto snapshot. Each run gets recent sample activity and its own database.
import { copyFileSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const dir = mkdtempSync(join(tmpdir(), 'landmarked-demo-'))
process.on('exit', () => rmSync(dir, { recursive: true, force: true }))
copyFileSync('seed/landmarks.db', join(dir, 'seen.db'))

process.env.SEEN_DATA_DIR = dir
process.env.SEEN_SPECIMEN = '1'
process.env.PORT ||= '8788'

// The database and specimen modules read their settings at import time.
await import('./index')
console.log(`LandMarked demo: http://localhost:${process.env.PORT}/dashboard.html`)
