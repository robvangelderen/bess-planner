import { openDB, type DBSchema } from 'idb'
import type { Id, Project } from '@/types/domain'

type ProjectRow = {
  id: Id
  name: string
  updatedAt: number
  data: Project
}

interface BessPlannerDB extends DBSchema {
  projects: {
    key: Id
    value: ProjectRow
    indexes: { 'by-updatedAt': number }
  }
  blobs: {
    key: string
    value: Blob
  }
}

export async function getDb() {
  return openDB<BessPlannerDB>('bess-planner', 1, {
    upgrade(db) {
      const projects = db.createObjectStore('projects', { keyPath: 'id' })
      projects.createIndex('by-updatedAt', 'updatedAt')
      db.createObjectStore('blobs')
    },
  })
}

export async function upsertProject(project: Project) {
  const db = await getDb()
  const row: ProjectRow = { id: project.meta.id, name: project.meta.name, updatedAt: project.meta.updatedAt, data: project }
  await db.put('projects', row)
}

export async function listProjects(): Promise<Array<Pick<ProjectRow, 'id' | 'name' | 'updatedAt'>>> {
  const db = await getDb()
  const rows = await db.getAllFromIndex('projects', 'by-updatedAt')
  rows.sort((a, b) => b.updatedAt - a.updatedAt)
  return rows.map((r) => ({ id: r.id, name: r.name, updatedAt: r.updatedAt }))
}

export async function getProject(id: Id): Promise<Project | null> {
  const db = await getDb()
  const row = await db.get('projects', id)
  return row?.data ?? null
}

export async function deleteProject(id: Id) {
  const db = await getDb()
  await db.delete('projects', id)
}

export async function putBlob(key: string, blob: Blob) {
  const db = await getDb()
  await db.put('blobs', blob, key)
}

export async function getBlob(key: string): Promise<Blob | null> {
  const db = await getDb()
  return (await db.get('blobs', key)) ?? null
}

