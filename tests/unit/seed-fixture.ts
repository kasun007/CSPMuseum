import fs from 'node:fs'
import path from 'node:path'
import { buildSeed } from '@/lib/seed-data'

const read = (f: string) => JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, '../../data/seed', f), 'utf8'))

export const seed = buildSeed(read('content.json'), read('halls.json'), read('books.json'), read('tours.json'), read('sri-lanka.json'), read('eidos.json'))
