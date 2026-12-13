import type { QueryClient } from '@tanstack/react-query'
import type { CurrentUser } from '../api/auth'

const PUBLIC_QUERY_ROOTS = new Set(['current-user', 'vacancies', 'health'])
const PROTECTED_PATH_PREFIXES = ['/resume', '/applications', '/company', '/employer']

export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PATH_PREFIXES.some(
    prefix => pathname === prefix || pathname.startsWith(`${prefix}/`),
  )
}

function isPrivateQueryKey(queryKey: readonly unknown[]): boolean {
  const root = queryKey[0]
  return typeof root !== 'string' || !PUBLIC_QUERY_ROOTS.has(root)
}

export function clearPrivateSessionCache(queryClient: QueryClient): void {
  queryClient.removeQueries({
    predicate: query => isPrivateQueryKey(query.queryKey),
  })
  queryClient.setQueryData(['current-user'], null)
}

export function resetPrivateQueriesForUserSwitch(
  queryClient: QueryClient,
  user: CurrentUser,
): void {
  queryClient.removeQueries({
    predicate: query => isPrivateQueryKey(query.queryKey),
  })
  queryClient.setQueryData(['current-user'], user)
}
