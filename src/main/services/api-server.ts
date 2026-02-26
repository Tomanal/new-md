import http from 'node:http'
import { boardService } from './board-service.js'

const API_PORT = 17634

let server: http.Server | null = null

function parseBody(req: http.IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    req.on('data', (chunk: Buffer) => { chunks.push(chunk) })
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf-8')))
    req.on('error', reject)
  })
}

function json(res: http.ServerResponse, status: number, data: unknown) {
  const body = JSON.stringify(data)
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, PUT, POST, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  })
  res.end(body, 'utf-8')
}

function textResponse(res: http.ServerResponse, status: number, msg: string) {
  json(res, status, { error: msg })
}

async function handleRequest(req: http.IncomingMessage, res: http.ServerResponse) {
  const url = new URL(req.url || '/', `http://localhost:${API_PORT}`)
  const method = req.method || 'GET'
  const parts = url.pathname.split('/').filter(Boolean) // e.g. ['api', 'boards', 'xxx', 'widgets', 'tasks.json']

  // CORS preflight
  if (method === 'OPTIONS') {
    json(res, 204, null)
    return
  }

  try {
    // GET /api/boards - list all boards with their widgets
    if (parts[0] === 'api' && parts[1] === 'boards' && !parts[2]) {
      if (method !== 'GET') return textResponse(res, 405, 'Method not allowed')
      const boards = await boardService.listBoards()
      const result = await Promise.all(
        boards.map(async (b) => {
          try {
            const config = await boardService.readBoardConfig(b.id)
            return {
              id: b.id,
              name: b.name,
              description: b.description,
              widgets: config.widgets.map((w) => ({
                id: w.id,
                type: w.type,
                title: w.title,
                dataFile: w.dataFile,
              })),
            }
          } catch {
            return { id: b.id, name: b.name, widgets: [] }
          }
        })
      )
      return json(res, 200, result)
    }

    // GET/PUT /api/boards/:boardId/widgets/:dataFile
    if (parts[0] === 'api' && parts[1] === 'boards' && parts[3] === 'widgets' && parts[4]) {
      const boardId = decodeURIComponent(parts[2])
      const dataFile = decodeURIComponent(parts[4])

      if (method === 'GET') {
        const data = await boardService.readWidgetData(boardId, dataFile)
        return json(res, 200, data)
      }

      if (method === 'PUT') {
        const body = await parseBody(req)
        const data = JSON.parse(body)
        await boardService.saveWidgetData(boardId, dataFile, data)
        return json(res, 200, { success: true })
      }

      return textResponse(res, 405, 'Method not allowed')
    }

    // GET /api/docs - list docs directory
    if (parts[0] === 'api' && parts[1] === 'docs' && !parts[2]) {
      if (method === 'GET') {
        // Will be implemented with doc-service
        return json(res, 200, [])
      }
      if (method === 'POST') {
        // Will be implemented with doc-service
        return textResponse(res, 501, 'Not implemented yet')
      }
    }

    // GET /api/info - server info
    if (parts[0] === 'api' && parts[1] === 'info') {
      return json(res, 200, {
        name: 'NewMD API',
        version: '1.0.0',
        port: API_PORT,
        boardsDirectory: boardService.getBoardsDirectory(),
      })
    }

    textResponse(res, 404, 'Not found')
  } catch (err) {
    console.error('API error:', err)
    textResponse(res, 500, err instanceof Error ? err.message : 'Internal error')
  }
}

export function startApiServer(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (server) {
      resolve()
      return
    }

    server = http.createServer((req, res) => {
      void handleRequest(req, res)
    })

    server.on('error', (err: NodeJS.ErrnoException) => {
      if (err.code === 'EADDRINUSE') {
        console.warn(`API port ${API_PORT} already in use, skipping API server`)
        server = null
        resolve()
      } else {
        reject(err)
      }
    })

    server.listen(API_PORT, '127.0.0.1', () => {
      console.log(`NewMD API server listening on http://127.0.0.1:${API_PORT}`)
      resolve()
    })
  })
}

export function stopApiServer(): Promise<void> {
  return new Promise((resolve) => {
    if (!server) {
      resolve()
      return
    }
    server.close(() => {
      server = null
      resolve()
    })
  })
}
