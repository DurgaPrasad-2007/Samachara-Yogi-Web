import { prisma } from '@/lib/prisma'
import { logger } from '@/lib/logger'

type UserTableInfo = {
  tableName: string
  columns: Set<string>
}

let cachedUserTableInfo: UserTableInfo | null = null

async function loadUserTableInfo(): Promise<UserTableInfo | null> {
  if (cachedUserTableInfo) return cachedUserTableInfo

  const tableCandidates = ['User', 'user']

  for (const tableName of tableCandidates) {
    const columns = await prisma.$queryRaw<{ column_name: string }[]>`
      SELECT column_name
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = ${tableName}
    `

    if (columns.length > 0) {
      cachedUserTableInfo = {
        tableName,
        columns: new Set(columns.map(col => col.column_name)),
      }
      return cachedUserTableInfo
    }
  }

  return null
}

function buildAssignments(
  columns: Set<string>,
  updates: Record<string, unknown>
): { assignments: string[]; values: unknown[] } {
  const assignments: string[] = []
  const values: unknown[] = []
  let index = 1

  Object.entries(updates).forEach(([key, value]) => {
    if (!columns.has(key)) return
    assignments.push(`"${key}" = $${index}`)
    values.push(value)
    index += 1
  })

  return { assignments, values }
}

export async function updateUserLoginState(
  userId: string,
  updates: Record<string, unknown>
): Promise<void> {
  try {
    const info = await loadUserTableInfo()
    if (!info) {
      logger.warn('User table not found; skipping login state update')
      return
    }

    const { assignments, values } = buildAssignments(info.columns, updates)
    if (assignments.length === 0) {
      return
    }

    const query = `UPDATE "${info.tableName}" SET ${assignments.join(', ')} WHERE id = $${
      assignments.length + 1
    }`

    await prisma.$executeRawUnsafe(query, ...values, userId)
  } catch (error: any) {
    logger.error('Failed to update login tracking fields', {
      error: error?.message,
    })
  }
}
