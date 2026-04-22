import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Plugin } from 'vite'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const MANIFEST = '__manifest__.json'

type ManifestEntry = {
  name: string
  fileName: string
  url: string
  format: 'fbx' | 'gltf'
}

function formatForFile(fileName: string): 'fbx' | 'gltf' {
  const low = fileName.toLowerCase()
  if (low.endsWith('.fbx')) return 'fbx'
  return 'gltf'
}

function listModelFiles(modelsDir: string): ManifestEntry[] {
  if (!fs.existsSync(modelsDir)) return []
  const names = fs
    .readdirSync(modelsDir)
    .filter((n: string) => n !== MANIFEST)
    .filter((n: string) => {
      const low = n.toLowerCase()
      return low.endsWith('.fbx') || low.endsWith('.glb') || low.endsWith('.gltf')
    })
  return names.map((fileName: string) => ({
    name: path.basename(fileName, path.extname(fileName)),
    fileName,
    url: `/models/${encodeURIComponent(fileName)}`,
    format: formatForFile(fileName),
  }))
}

function contentType(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase()
  if (ext === '.fbx') return 'application/octet-stream'
  if (ext === '.glb') return 'model/gltf-binary'
  if (ext === '.gltf') return 'model/gltf+json'
  return 'application/octet-stream'
}

/**
 * Serves `./models` at `/models/*` and exposes `/models/__manifest__.json` listing
 * `.fbx`, `.glb`, and `.gltf` files for the Asset Library.
 */
export function modelsFolderPlugin(): Plugin {
  const modelsDir = path.join(__dirname, 'models')

  return {
    name: 'bess-models-folder',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const raw = req.url?.split('?')[0] ?? ''
        if (!raw.startsWith('/models/')) {
          next()
          return
        }
        const rel = decodeURIComponent(raw.slice('/models/'.length))
        if (rel.includes('..') || rel.includes('/') || rel.includes('\\')) {
          res.statusCode = 400
          res.end('Invalid path')
          return
        }

        if (rel === MANIFEST) {
          const files = listModelFiles(modelsDir)
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ files }))
          return
        }

        const filePath = path.join(modelsDir, rel)
        const resolvedModels = path.resolve(modelsDir)
        const resolvedFile = path.resolve(filePath)
        if (!resolvedFile.startsWith(resolvedModels + path.sep)) {
          res.statusCode = 400
          res.end('Invalid path')
          return
        }
        if (!fs.existsSync(resolvedFile) || !fs.statSync(resolvedFile).isFile()) {
          next()
          return
        }
        res.setHeader('Content-Type', contentType(resolvedFile))
        fs.createReadStream(resolvedFile).pipe(res)
      })
    },
    closeBundle() {
      const outModels = path.join(__dirname, 'dist', 'models')
      fs.mkdirSync(outModels, { recursive: true })
      if (fs.existsSync(modelsDir)) {
        fs.cpSync(modelsDir, outModels, { recursive: true })
      }
      const files = listModelFiles(outModels)
      fs.writeFileSync(path.join(outModels, MANIFEST), JSON.stringify({ files }, null, 0), 'utf8')
    },
  }
}
