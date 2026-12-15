import { afterEach, expect, it, vi } from 'vitest'
import { getVacancies, getVacancy } from '../src/shared/api/vacancies'

afterEach(() => vi.unstubAllGlobals())

it('requests the selected page with the API prefix and accepts an empty page', async () => {
  const result = { items: [], page: 2, pageSize: 3, totalCount: 0, totalPages: 0 }
  const fetchMock = vi.fn().mockResolvedValue(Response.json(result))
  vi.stubGlobal('fetch', fetchMock)
  await expect(getVacancies(2)).resolves.toEqual(result)
  expect(fetchMock).toHaveBeenCalledWith('/api/vacancies?page=2&pageSize=3', expect.anything())
})

it('accepts a vacancy with optional salary fields', async () => {
  const result = { items: [{ id: '1', title: 'Разработчик', city: 'Москва', workFormat: 'Remote', salaryTo: null,
    company: { id: '2', name: 'Учебная компания' }, publishedAt: '2026-09-20T09:00:00Z' }], page: 1, pageSize: 3, totalCount: 1, totalPages: 1 }
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(result)))
  await expect(getVacancies(1)).resolves.toEqual(result)
})

it.each([{}, { items: [null], page: 1, pageSize: 3, totalCount: 1, totalPages: 1 }])('rejects malformed catalog data: %j', async (data) => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(data)))
  await expect(getVacancies(1)).rejects.toMatchObject({ code: 'invalid_response' })
})

const vacancyDetails = {
  id: 'vacancy-1',
  title: 'Разработчик',
  description: 'Разработка веб-приложения',
  requirements: 'Знание TypeScript',
  city: 'Москва',
  workFormat: 'Remote',
  salaryFrom: 150_000,
  salaryTo: null,
  status: 'Published',
  company: { id: 'company-1', name: 'Учебная компания' },
  publishedAt: '2026-09-20T09:00:00Z',
}

it('requests and accepts a published vacancy by id', async () => {
  const fetchMock = vi.fn().mockResolvedValue(Response.json(vacancyDetails))
  vi.stubGlobal('fetch', fetchMock)

  await expect(getVacancy('vacancy-1')).resolves.toEqual(vacancyDetails)
  expect(fetchMock).toHaveBeenCalledWith('/api/vacancies/vacancy-1', expect.anything())
})

it('preserves the unavailable vacancy error from the API', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(
    { code: 'vacancy_not_found', message: 'Опубликованная вакансия не найдена.' },
    { status: 404 },
  )))

  await expect(getVacancy('missing')).rejects.toMatchObject({ status: 404, code: 'vacancy_not_found' })
})

it('rejects malformed vacancy details', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ ...vacancyDetails, requirements: null })))

  await expect(getVacancy('vacancy-1')).rejects.toMatchObject({ code: 'invalid_response' })
})
