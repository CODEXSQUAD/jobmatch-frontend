import { ApiError, requestJson } from './client'

export type WorkFormat = 'Office' | 'Remote' | 'Hybrid'

interface VacancyBase {
  id: string
  title: string
  city: string
  workFormat: WorkFormat
  salaryFrom?: number | null
  salaryTo?: number | null
  company: { id: string; name: string }
}

export interface VacancySummary extends VacancyBase {
  publishedAt: string
}

export interface VacancyDetails extends VacancyBase {
  description: string
  requirements: string
  status: 'Published'
  publishedAt: string | null
}

export interface VacancyPage {
  items: VacancySummary[]
  page: number
  pageSize: number
  totalCount: number
  totalPages: number
}

export interface VacancyQuery {
  q?: string
  city?: string
  workFormat?: WorkFormat | ''
  page: number
  pageSize: number
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isSalary(value: unknown): boolean {
  return value === undefined || value === null || (typeof value === 'number' && Number.isInteger(value) && value >= 0)
}

function isVacancyBase(value: unknown): value is VacancyBase {
  return isRecord(value)
    && typeof value.id === 'string' && typeof value.title === 'string'
    && typeof value.city === 'string'
    && ['Office', 'Remote', 'Hybrid'].includes(String(value.workFormat))
    && isSalary(value.salaryFrom) && isSalary(value.salaryTo)
    && isRecord(value.company) && typeof value.company.id === 'string'
    && typeof value.company.name === 'string'
}

function isVacancySummary(value: unknown): value is VacancySummary {
  if (!isVacancyBase(value)) return false
  const details = value as unknown as Record<string, unknown>
  return typeof details.publishedAt === 'string'
}

function isVacancyDetails(value: unknown): value is VacancyDetails {
  if (!isVacancyBase(value)) return false
  const details = value as unknown as Record<string, unknown>
  return typeof details.description === 'string'
    && typeof details.requirements === 'string'
    && details.status === 'Published'
    && (details.publishedAt === null || typeof details.publishedAt === 'string')
}

export async function getVacancies(filters: VacancyQuery, signal?: AbortSignal): Promise<VacancyPage> {
  const query = new URLSearchParams()
  const q = filters.q?.trim()
  const city = filters.city?.trim()
  if (q) query.set('q', q)
  if (city) query.set('city', city)
  if (filters.workFormat) query.set('workFormat', filters.workFormat)
  query.set('page', String(filters.page))
  query.set('pageSize', String(filters.pageSize))
  const data = await requestJson<unknown>(`/api/vacancies?${query}`, { signal })
  if (!isRecord(data) || !Array.isArray(data.items) || !data.items.every(isVacancySummary)
    || !['page', 'pageSize', 'totalCount', 'totalPages'].every(key => Number.isInteger(data[key]))
    || Number(data.page) < 1 || Number(data.pageSize) < 1
    || Number(data.totalCount) < 0 || Number(data.totalPages) < 0) {
    throw new ApiError('Сервер вернул некорректный список вакансий.', undefined, 'invalid_response')
  }
  return data as unknown as VacancyPage
}

export async function getVacancy(vacancyId: string, signal?: AbortSignal): Promise<VacancyDetails> {
  const data = await requestJson<unknown>(`/api/vacancies/${encodeURIComponent(vacancyId)}`, { signal })
  if (!isVacancyDetails(data)) {
    throw new ApiError('Сервер вернул некорректную вакансию.', undefined, 'invalid_response')
  }
  return data
}
