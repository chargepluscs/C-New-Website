'use client'

import type { DefaultCellComponentProps } from 'payload'

type JoinData = { docs?: unknown[]; hasNextPage?: boolean; totalDocs?: number } | null | undefined

/** List-view cell for a join field: the number of linked documents ("12", "10+"). */
export function JoinCountCell({ cellData }: DefaultCellComponentProps) {
  const data = cellData as JoinData
  const n = data?.totalDocs ?? data?.docs?.length ?? 0
  return <span>{data?.hasNextPage && data.totalDocs == null ? `${n}+` : n}</span>
}
