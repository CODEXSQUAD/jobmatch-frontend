import { useEffect, useState } from 'react'
import { Alert, Box, Button, Divider, Paper, Stack, TextField, Typography } from '@mui/material'
import { useMutation, useQuery } from '@tanstack/react-query'
import { ApiError } from '../shared/api/client'
import { getMyResume, saveMyResume } from '../shared/api/resume'
import type { Education, Resume, WorkExperience } from '../shared/api/resume'

const emptyResume: Resume = {
  fullName: '', contactEmail: '', contactPhone: '', desiredPosition: '', summary: '',
  skills: [], workExperience: [], education: [],
}

const emptyWorkExperience: WorkExperience = {
  companyName: '', position: '', startedOn: '', endedOn: null, description: null,
}

const emptyEducation: Education = {
  institution: '', specialty: '', degree: null, graduationYear: null,
}

export function ResumePage() {
  const [form, setForm] = useState(emptyResume)
  const [skills, setSkills] = useState('')
  const resume = useQuery({ queryKey: ['resume'], queryFn: getMyResume, retry: false })
  const save = useMutation({
    mutationFn: () => saveMyResume({ ...form, skills: skills.split(',').map(item => item.trim()).filter(Boolean) }),
    onSuccess: data => { setForm(data); setSkills(data.skills.join(', ')) },
  })

  useEffect(() => {
    if (resume.data) { setForm(resume.data); setSkills(resume.data.skills.join(', ')) }
  }, [resume.data])

  const set = (field: keyof Resume) => (event: React.ChangeEvent<HTMLInputElement>) =>
    setForm(current => ({ ...current, [field]: event.target.value }))
  const updateWorkExperience = <Field extends keyof WorkExperience>(index: number, field: Field, value: WorkExperience[Field]) =>
    setForm(current => ({
      ...current,
      workExperience: current.workExperience.map((item, itemIndex) => itemIndex === index ? { ...item, [field]: value } : item),
    }))
  const removeWorkExperience = (index: number) =>
    setForm(current => ({ ...current, workExperience: current.workExperience.filter((_item, itemIndex) => itemIndex !== index) }))
  const updateEducation = <Field extends keyof Education>(index: number, field: Field, value: Education[Field]) =>
    setForm(current => ({
      ...current,
      education: current.education.map((item, itemIndex) => itemIndex === index ? { ...item, [field]: value } : item),
    }))
  const removeEducation = (index: number) =>
    setForm(current => ({ ...current, education: current.education.filter((_item, itemIndex) => itemIndex !== index) }))
  const newResume = resume.error instanceof ApiError && resume.error.status === 404

  return (
    <Stack spacing={3} sx={{ maxWidth: 760 }}>
      <Box>
        <Typography variant="overline" color="text.secondary">Профиль соискателя</Typography>
        <Typography variant="h1">Моё резюме</Typography>
        <Typography color="text.secondary">Заполненное резюме требуется для отправки отклика.</Typography>
      </Box>
      {resume.isError && !newResume && <Alert severity="error">{resume.error.message}</Alert>}
      {newResume && <Alert severity="info">Резюме ещё не заполнено. Создайте его сейчас.</Alert>}
      <Paper variant="outlined" sx={{ p: { xs: 3, md: 4 } }}>
        <Stack component="form" spacing={2.5} onSubmit={event => { event.preventDefault(); save.mutate() }}>
          <TextField label="Имя и фамилия" required value={form.fullName} onChange={set('fullName')} />
          <TextField label="Контактный email" type="email" required value={form.contactEmail} onChange={set('contactEmail')} />
          <TextField label="Телефон" required value={form.contactPhone} onChange={set('contactPhone')} />
          <TextField label="Желаемая должность" required value={form.desiredPosition} onChange={set('desiredPosition')} />
          <TextField label="О себе и опыте" required multiline minRows={4} value={form.summary} onChange={set('summary')} />
          <TextField label="Навыки" value={skills} onChange={event => setSkills(event.target.value)} helperText="Перечислите через запятую, например: C#, PostgreSQL, Docker" />

          <Divider />
          <Stack component="section" spacing={2} aria-labelledby="work-experience-heading">
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ alignItems: { sm: 'center' } }}>
              <Box sx={{ flex: 1 }}>
                <Typography id="work-experience-heading" variant="h2">Опыт работы</Typography>
                <Typography color="text.secondary">Добавьте места работы, начиная с наиболее актуального.</Typography>
              </Box>
              <Button type="button" variant="outlined" onClick={() => setForm(current => ({
                ...current, workExperience: [...current.workExperience, { ...emptyWorkExperience }],
              }))}>Добавить место работы</Button>
            </Stack>
            {form.workExperience.length === 0 && <Alert severity="info">Опыт работы пока не добавлен.</Alert>}
            {form.workExperience.map((item, index) => (
              <Paper key={index} variant="outlined" sx={{ p: { xs: 2, sm: 3 } }}>
                <Stack spacing={2}>
                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                    <Typography sx={{ flex: 1, fontWeight: 700 }}>Место работы {index + 1}</Typography>
                    <Button type="button" color="error" onClick={() => removeWorkExperience(index)}
                      aria-label={`Удалить место работы ${index + 1}`}>Удалить</Button>
                  </Stack>
                  <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
                    <TextField label="Компания" required value={item.companyName}
                      onChange={event => updateWorkExperience(index, 'companyName', event.target.value)}
                      slotProps={{ htmlInput: { maxLength: 200 } }} />
                    <TextField label="Должность" required value={item.position}
                      onChange={event => updateWorkExperience(index, 'position', event.target.value)}
                      slotProps={{ htmlInput: { maxLength: 200 } }} />
                    <TextField label="Дата начала" type="date" required value={item.startedOn}
                      onChange={event => updateWorkExperience(index, 'startedOn', event.target.value)}
                      slotProps={{ inputLabel: { shrink: true } }} />
                    <TextField label="Дата окончания" type="date" value={item.endedOn ?? ''}
                      onChange={event => updateWorkExperience(index, 'endedOn', event.target.value || null)}
                      slotProps={{ inputLabel: { shrink: true } }} helperText="Оставьте пустым, если работаете сейчас" />
                  </Box>
                  <TextField label="Описание обязанностей" multiline minRows={3} value={item.description ?? ''}
                    onChange={event => updateWorkExperience(index, 'description', event.target.value || null)} />
                </Stack>
              </Paper>
            ))}
          </Stack>

          <Divider />
          <Stack component="section" spacing={2} aria-labelledby="education-heading">
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ alignItems: { sm: 'center' } }}>
              <Box sx={{ flex: 1 }}>
                <Typography id="education-heading" variant="h2">Образование</Typography>
                <Typography color="text.secondary">Укажите учебные заведения и полученные специальности.</Typography>
              </Box>
              <Button type="button" variant="outlined" onClick={() => setForm(current => ({
                ...current, education: [...current.education, { ...emptyEducation }],
              }))}>Добавить образование</Button>
            </Stack>
            {form.education.length === 0 && <Alert severity="info">Образование пока не добавлено.</Alert>}
            {form.education.map((item, index) => (
              <Paper key={index} variant="outlined" sx={{ p: { xs: 2, sm: 3 } }}>
                <Stack spacing={2}>
                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                    <Typography sx={{ flex: 1, fontWeight: 700 }}>Образование {index + 1}</Typography>
                    <Button type="button" color="error" onClick={() => removeEducation(index)}
                      aria-label={`Удалить образование ${index + 1}`}>Удалить</Button>
                  </Stack>
                  <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
                    <TextField label="Учебное заведение" required value={item.institution}
                      onChange={event => updateEducation(index, 'institution', event.target.value)}
                      slotProps={{ htmlInput: { maxLength: 250 } }} />
                    <TextField label="Специальность" required value={item.specialty}
                      onChange={event => updateEducation(index, 'specialty', event.target.value)}
                      slotProps={{ htmlInput: { maxLength: 200 } }} />
                    <TextField label="Степень" value={item.degree ?? ''}
                      onChange={event => updateEducation(index, 'degree', event.target.value || null)}
                      slotProps={{ htmlInput: { maxLength: 100 } }} />
                    <TextField label="Год окончания" type="number" value={item.graduationYear ?? ''}
                      onChange={event => updateEducation(index, 'graduationYear', event.target.value === '' ? null : Number(event.target.value))}
                      slotProps={{ htmlInput: { min: 1900, max: 9999, step: 1 } }} />
                  </Box>
                </Stack>
              </Paper>
            ))}
          </Stack>

          {save.isError && <Alert severity="error">{save.error.message}</Alert>}
          {save.isSuccess && <Alert severity="success">Резюме сохранено.</Alert>}
          <Button type="submit" variant="contained" size="large" disabled={save.isPending}>Сохранить резюме</Button>
        </Stack>
      </Paper>
    </Stack>
  )
}
