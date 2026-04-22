import type { Project } from '@/types/domain'
import { createId } from '@/domain/ids'

export function createNewProject(name = 'New Project'): Project {
  const now = Date.now()
  const projectId = createId('proj')
  return {
    meta: {
      id: projectId,
      name,
      createdAt: now,
      updatedAt: now,
      version: 1,
    },
    site: {
      groundSizeMeters: 1000,
    },
    grid: {
      enabled: true,
      sizeMeters: 1,
      snapEnabled: true,
      snapRotationDeg: 15,
    },
    camera: {
      mode: 'perspective',
      topDown: false,
      position: [45, 32, 45],
      target: [0, 0, 0],
    },
    assets: {},
    objects: {},
    selection: { selectedIds: [] },
  }
}

