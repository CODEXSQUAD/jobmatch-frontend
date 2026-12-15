import { requestJson } from './client'

export type WorkExperience = {
  companyName: string
  position: string
  startedOn: string
  endedOn: string | null
  description: string | null
}

export type Education = {
  institution: string
  specialty: string
  degree: string | null
  graduationYear: number | null
}

export type Resume = {
  fullName: string
  contactEmail: string
  contactPhone: string
  desiredPosition: string
  summary: string
  skills: string[]
  workExperience: WorkExperience[]
  education: Education[]
}

export function getMyResume() {
  return requestJson<Resume>('/api/resume/me', { cache: 'no-store' })
}

export function saveMyResume(resume: Resume) {
  const normalized: Resume = {
    ...resume,
    workExperience: resume.workExperience.map(item => ({
      ...item,
      endedOn: item.endedOn?.trim() || null,
      description: item.description?.trim() || null,
    })),
    education: resume.education.map(item => ({
      ...item,
      degree: item.degree?.trim() || null,
      graduationYear: Number.isInteger(item.graduationYear) ? item.graduationYear : null,
    })),
  }
  return requestJson<Resume>('/api/resume/me', {
    method: 'PUT',
    body: JSON.stringify(normalized),
  })
}
