import type { Access, FieldAccess } from 'payload'

/**
 * Roles: `admin` manages users, site settings and leads' lifecycle; `editor` manages content.
 * Roles are saved to the JWT, so these checks need no database lookup.
 */
export type Role = 'admin' | 'editor'

type MaybeUser = { roles?: Role[] | null; collection?: string } | null | undefined

export const hasRole = (user: MaybeUser, ...roles: Role[]) =>
  Boolean(user?.collection === 'users' && user.roles?.some((r) => roles.includes(r)))

export const isAdmin: Access = ({ req: { user } }) => hasRole(user as MaybeUser, 'admin')

export const isStaff: Access = ({ req: { user } }) =>
  hasRole(user as MaybeUser, 'admin', 'editor')

export const isAdminField: FieldAccess = ({ req: { user } }) =>
  hasRole(user as MaybeUser, 'admin')

export const anyone: Access = () => true

/** Staff see drafts; the public only sees published documents (collections with drafts). */
export const publishedOrStaff: Access = ({ req: { user } }) =>
  hasRole(user as MaybeUser, 'admin', 'editor') ? true : { _status: { equals: 'published' } }

/** Admins see every user; anyone else only themselves. */
export const adminOrSelf: Access = ({ req: { user } }) => {
  if (!user) return false
  if (hasRole(user as MaybeUser, 'admin')) return true
  return { id: { equals: user.id } }
}

/** Standard access for public content collections. */
export const contentAccess = {
  read: anyone,
  create: isStaff,
  update: isStaff,
  delete: isStaff,
}
