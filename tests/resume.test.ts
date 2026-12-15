import { afterEach, describe, expect, it, vi } from 'vitest'
import { getMyResume, saveMyResume } from '../src/shared/api/resume'
import type { Resume } from '../src/shared/api/resume'

afterEach(() => vi.unstubAllGlobals())

const resume: Resume = {
  fullName: 'Анна Смирнова',
  contactEmail: 'anna@example.test',
  contactPhone: '+70000000000',
  desiredPosition: 'Frontend-разработчик',
  summary: 'Разрабатываю интерфейсы.',
  skills: ['TypeScript', 'React'],
  workExperience: [{
    companyName: 'Пример компании',
    position: 'Разработчик',
    startedOn: '2024-01-15',
    endedOn: null,
    description: 'Интерфейсы продукта',
  }],
  education: [{
    institution: 'Пример университета',
    specialty: 'Программная инженерия',
    degree: 'Бакалавр',
    graduationYear: 2024,
  }],
}

describe('resume API', () => {
  it('loads saved work experience and education for reopening the form', async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json(resume))
    vi.stubGlobal('fetch', fetchMock)

    await expect(getMyResume()).resolves.toEqual(resume)
    expect(fetchMock).toHaveBeenCalledWith('/api/resume/me', expect.objectContaining({ cache: 'no-store' }))
  })

  it('saves work experience and education with the resume', async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json(resume))
    vi.stubGlobal('fetch', fetchMock)

    await expect(saveMyResume(resume)).resolves.toEqual(resume)

    expect(fetchMock).toHaveBeenCalledWith('/api/resume/me', expect.objectContaining({
      method: 'PUT',
      body: JSON.stringify(resume),
    }))
  })

  it('saves empty lists and converts blank optional fields to null', async () => {
    const input: Resume = {
      ...resume,
      workExperience: [{ ...resume.workExperience[0], endedOn: '', description: '   ' }],
      education: [{ ...resume.education[0], degree: '', graduationYear: null }],
    }
    const normalized: Resume = {
      ...input,
      workExperience: [{ ...input.workExperience[0], endedOn: null, description: null }],
      education: [{ ...input.education[0], degree: null, graduationYear: null }],
    }
    const fetchMock = vi.fn().mockResolvedValue(Response.json(normalized))
    vi.stubGlobal('fetch', fetchMock)

    await saveMyResume(input)

    expect(fetchMock).toHaveBeenCalledWith('/api/resume/me', expect.objectContaining({ body: JSON.stringify(normalized) }))
  })

  it('saves completely empty experience and education collections', async () => {
    const input = { ...resume, workExperience: [], education: [] }
    const fetchMock = vi.fn().mockResolvedValue(Response.json(input))
    vi.stubGlobal('fetch', fetchMock)

    await saveMyResume(input)

    expect(fetchMock).toHaveBeenCalledWith('/api/resume/me', expect.objectContaining({ body: JSON.stringify(input) }))
  })
})
