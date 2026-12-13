import { QueryClient } from '@tanstack/react-query'
import { describe, expect, it } from 'vitest'
import {
  clearPrivateSessionCache,
  isProtectedPath,
  resetPrivateQueriesForUserSwitch,
} from '../src/shared/auth/sessionCleanup'

describe('session cleanup on logout and account switch', () => {
  it('clears all private cached queries and resets current-user on logout while keeping public queries', () => {
    const queryClient = new QueryClient()
    queryClient.setQueryData(['current-user'], { id: 'u1', email: 'a@example.test', role: 'Candidate' })
    queryClient.setQueryData(['resume'], { fullName: 'Иван Петров' })
    queryClient.setQueryData(['applications'], [{ id: 'app-1' }])
    queryClient.setQueryData(['credits'], { balance: 4, dailyLimit: 5 })
    queryClient.setQueryData(['company'], { name: 'Северный Код' })
    queryClient.setQueryData(['employer-vacancies'], [{ id: 'vac-1' }])
    queryClient.setQueryData(['vacancy-applications', 'vac-1'], [{ id: 'app-1' }])
    queryClient.setQueryData(['vacancies', { page: 1 }], { items: [] })
    queryClient.setQueryData(['health'], { status: 'ok' })

    clearPrivateSessionCache(queryClient)

    expect(queryClient.getQueryData(['current-user'])).toBeNull()
    expect(queryClient.getQueryData(['resume'])).toBeUndefined()
    expect(queryClient.getQueryData(['applications'])).toBeUndefined()
    expect(queryClient.getQueryData(['credits'])).toBeUndefined()
    expect(queryClient.getQueryData(['company'])).toBeUndefined()
    expect(queryClient.getQueryData(['employer-vacancies'])).toBeUndefined()
    expect(queryClient.getQueryData(['vacancy-applications', 'vac-1'])).toBeUndefined()
    expect(queryClient.getQueryData(['vacancies', { page: 1 }])).toEqual({ items: [] })
    expect(queryClient.getQueryData(['health'])).toEqual({ status: 'ok' })
  })

  it('drops previous user private cache when another account signs in', () => {
    const queryClient = new QueryClient()
    queryClient.setQueryData(['resume'], { fullName: 'Старый пользователь' })
    queryClient.setQueryData(['applications'], [{ id: 'old-app' }])

    const nextUser = { id: 'u2', email: 'b@example.test', role: 'Employer' as const }
    resetPrivateQueriesForUserSwitch(queryClient, nextUser)

    expect(queryClient.getQueryData(['current-user'])).toEqual(nextUser)
    expect(queryClient.getQueryData(['resume'])).toBeUndefined()
    expect(queryClient.getQueryData(['applications'])).toBeUndefined()
  })

  it('identifies protected candidate and employer routes accurately', () => {
    expect(isProtectedPath('/resume')).toBe(true)
    expect(isProtectedPath('/applications')).toBe(true)
    expect(isProtectedPath('/company')).toBe(true)
    expect(isProtectedPath('/employer/vacancies')).toBe(true)
    expect(isProtectedPath('/employer/vacancies/123/applications')).toBe(true)

    expect(isProtectedPath('/')).toBe(false)
    expect(isProtectedPath('/vacancies')).toBe(false)
    expect(isProtectedPath('/auth')).toBe(false)
    expect(isProtectedPath('/system')).toBe(false)
  })
})
