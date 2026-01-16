import { Low } from 'lowdb'
import { JSONFile } from 'lowdb/node'
import path from 'path'
import fs from 'fs'

type User = any

const DB_FILE = process.env.DB_FILE || path.resolve(__dirname, '..', '..', 'db.json')

let db: Low<any>

export const initDb = async () => {
  console.log('Initializing database...');
  const adapter = new JSONFile(DB_FILE)
  db = new Low(adapter, { users: [], messages: [], collaborationRequests: [], documents: [], teams: [] })
  await db.read()
  console.log('Database file read');
  if (!db.data) {
    console.log('No data found, initializing empty database');
    db.data = { users: [], messages: [], collaborationRequests: [], documents: [], teams: [] }
    await db.write()
  }
  console.log('Database initialized with data:', Object.keys(db.data));
}

export const getDb = () => {
  if (!db) throw new Error('DB not initialized')
  return db
}

export const saveDb = async () => {
  if (!db) throw new Error('DB not initialized')
  await db.write()
}
