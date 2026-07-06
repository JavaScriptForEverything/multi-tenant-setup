
import type { RequestHandler } from 'express'
import mime from 'mime-types'
import fs from 'node:fs'
import {
  resolveFile,
  getFileStat,
  createReadStream
} from './localFile.service'
import { appError } from '@/shared/errors/httpError.factory'

export const getUserFile: RequestHandler = (req, res, next) => {
  try {
    const file = resolveFile(req.originalUrl)
    if (!fs.existsSync(file)) return next(appError('File does not exist', 404))

    const { size } = getFileStat(file)
    const range = req.headers.range

    if (!range) {
      res.status(200).header({
        'Content-Length': size,
        'Accept-Ranges': 'bytes',
        'Content-Type': mime.lookup(file) || 'application/octet-stream'
      })
      return createReadStream(file).pipe(res)
    }

    const [startStr, endStr] = range.replace('bytes=', '').split('-')
    const start = Number(startStr)
    const end = endStr ? Number(endStr) : size - 1

    if (start >= size) return next(appError('Range not satisfiable', 416))

    res.status(206).header({
      'Content-Range': `bytes ${start}-${end}/${size}`,
      'Content-Length': end - start + 1,
      'Accept-Ranges': 'bytes',
      'Content-Type': mime.lookup(file) || 'application/octet-stream'
    })

    createReadStream(file, { start, end }).pipe(res)
  } catch (err) {
    next(err)
  }
}
