import fs from 'node:fs'
import path from 'node:path'

export const resolveFile = (url: string) => path.join(process.cwd(), url)

export const getFileStat = (file: string) => fs.statSync(file)

export const createReadStream = ( file: string, range?: { start: number; end: number }) =>
  range
    ? fs.createReadStream(file, range)
    : fs.createReadStream(file)
