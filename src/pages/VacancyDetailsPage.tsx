import { useRef, useState } from 'react'
import { Alert, Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Divider, Paper, Stack, TextField, Typography } from '@mui/material'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useParams } from 'react-router'
import { ApiError } from '../shared/api/client'
import { applyToVacancy, createApplicationAttempt } from '../shared/api/applications'
import type { ApplicationAttempt } from '../shared/api/applications'
import { getCurrentUser } from '../shared/api/auth'
import { getVacancy } from '../shared/api/vacancies'
import type { VacancyDetails, WorkFormat } from '../shared/api/vacancies'

const formats: Record<WorkFormat, string> = { Office: 'Офис', Remote: 'Удалённо', Hybrid: 'Гибрид' }
const money = new Intl.NumberFormat('ru-RU')

function salary({ salaryFrom, salaryTo }: VacancyDetails) {
  if (salaryFrom != null && salaryTo != null) return `${money.format(salaryFrom)}–${money.format(salaryTo)} ₽ / месяц`
  if (salaryFrom != null) return `от ${money.format(salaryFrom)} ₽ / месяц`
  if (salaryTo != null) return `до ${money.format(salaryTo)} ₽ / месяц`
  return 'Зарплата не указана'
}

export function VacancyDetailsPage() {
  const { vacancyId = '' } = useParams<{ vacancyId: string }>()
  const queryClient = useQueryClient()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [coverLetter, setCoverLetter] = useState('')
  const [attempt, setAttempt] = useState<ApplicationAttempt | null>(null)
  const submissionInFlight = useRef(false)
  const vacancy = useQuery({
    queryKey: ['vacancy', vacancyId],
    queryFn: ({ signal }) => getVacancy(vacancyId, signal),
    enabled: Boolean(vacancyId),
    retry: false,
  })
  const currentUser = useQuery({
    queryKey: ['current-user'],
    queryFn: getCurrentUser,
    retry: false,
    staleTime: 30_000,
  })
  const apply = useMutation({
    mutationFn: applyToVacancy,
    onSuccess: () => {
      setDialogOpen(false)
      void queryClient.invalidateQueries({ queryKey: ['credits'] })
      void queryClient.invalidateQueries({ queryKey: ['applications'] })
    },
    onSettled: () => { submissionInFlight.current = false },
  })

  const openApplication = () => {
    setCoverLetter('')
    setAttempt(null)
    apply.reset()
    setDialogOpen(true)
  }

  const closeApplication = () => {
    if (apply.isPending) return
    setDialogOpen(false)
    setAttempt(null)
  }

  const changeCoverLetter = (value: string) => {
    setCoverLetter(value)
    if (attempt) {
      setAttempt(null)
      apply.reset()
    }
  }

  const submitApplication = () => {
    if (submissionInFlight.current) return
    const currentAttempt = attempt ?? createApplicationAttempt(vacancyId, coverLetter)
    if (!attempt) setAttempt(currentAttempt)
    submissionInFlight.current = true
    apply.mutate(currentAttempt)
  }

  const applicationError = apply.error instanceof ApiError ? apply.error : null
  const terminalError = applicationError?.code === 'resume_required'
    || applicationError?.code === 'application_already_exists'
    || applicationError?.code === 'credit_limit_exhausted'

  if (!vacancyId) {
    return (
      <Stack spacing={2} sx={{ alignItems: 'flex-start' }}>
        <Alert severity="error">В адресе не указан идентификатор вакансии.</Alert>
        <Button component={Link} to="/vacancies" variant="outlined">Вернуться к вакансиям</Button>
      </Stack>
    )
  }

  if (vacancy.isPending) {
    return (
      <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }} role="status">
        <CircularProgress size={24} aria-label="Загрузка вакансии" />
        <Typography>Загружаем вакансию…</Typography>
      </Stack>
    )
  }

  if (vacancy.isError) {
    const unavailable = vacancy.error instanceof ApiError && vacancy.error.status === 404
    return (
      <Stack spacing={2} sx={{ alignItems: 'flex-start', maxWidth: 720 }}>
        <Alert severity={unavailable ? 'warning' : 'error'}>
          {unavailable ? 'Вакансия не найдена или больше недоступна.' : vacancy.error.message}
        </Alert>
        {!unavailable && <Button variant="outlined" onClick={() => void vacancy.refetch()}>Повторить загрузку</Button>}
        <Button component={Link} to="/vacancies">Вернуться к вакансиям</Button>
      </Stack>
    )
  }

  return (
    <Stack spacing={3} sx={{ maxWidth: 900 }}>
      <Button component={Link} to="/vacancies" sx={{ alignSelf: 'flex-start' }}>← Все вакансии</Button>
      <Paper component="article" variant="outlined" sx={{ p: { xs: 3, md: 5 } }}>
        <Stack spacing={3}>
          <Box>
            <Typography variant="overline" color="text.secondary">{vacancy.data.company.name}</Typography>
            <Typography variant="h1" sx={{ mt: 0.5 }}>{vacancy.data.title}</Typography>
            <Stack direction="row" spacing={1} useFlexGap sx={{ mt: 2, flexWrap: 'wrap' }}>
              <Chip label={vacancy.data.city} />
              <Chip label={formats[vacancy.data.workFormat]} variant="outlined" />
            </Stack>
          </Box>

          <Typography sx={{ fontSize: { xs: 20, md: 24 }, fontWeight: 700 }}>{salary(vacancy.data)}</Typography>
          <Divider />

          <Box>
            <Typography variant="h2" gutterBottom>Описание вакансии</Typography>
            <Typography sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.7 }}>{vacancy.data.description}</Typography>
          </Box>
          <Box>
            <Typography variant="h2" gutterBottom>Требования</Typography>
            <Typography sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.7 }}>{vacancy.data.requirements}</Typography>
          </Box>

          <Divider />
          {apply.isSuccess && <Alert severity="success">Отклик отправлен. Работодатель увидит снимок текущего резюме.</Alert>}

          {currentUser.isPending ? (
            <Typography color="text.secondary">Проверяем доступность отклика…</Typography>
          ) : currentUser.data?.role === 'Candidate' ? (
            <Button variant="contained" size="large" onClick={openApplication} disabled={apply.isSuccess} sx={{ alignSelf: 'flex-start' }}>
              {apply.isSuccess ? 'Отклик отправлен' : 'Откликнуться'}
            </Button>
          ) : currentUser.data?.role === 'Employer' ? (
            <Alert severity="info">Откликаться на вакансии могут только пользователи с ролью соискателя.</Alert>
          ) : (
            <Alert severity="info" action={<Button component={Link} to="/auth" color="inherit">Войти</Button>}>
              Войдите как соискатель, чтобы откликнуться на вакансию.
            </Alert>
          )}
        </Stack>
      </Paper>

      <Dialog open={dialogOpen} onClose={closeApplication} fullWidth maxWidth="sm">
        <Box component="form" onSubmit={event => { event.preventDefault(); submitApplication() }}>
          <DialogTitle>Отклик на вакансию</DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ pt: 1 }}>
              <Typography color="text.secondary">
                Резюме будет отправлено работодателю в текущем виде. Сопроводительное письмо можно оставить пустым.
              </Typography>
              <TextField label="Сопроводительное письмо" multiline minRows={5} value={coverLetter}
                onChange={event => changeCoverLetter(event.target.value)} disabled={apply.isPending}
                slotProps={{ htmlInput: { maxLength: 4_000 } }} helperText={`${coverLetter.length} / 4000`} />
              {apply.isError && (
                <Alert severity="error">
                  {apply.error.message}
                  {(applicationError?.code === 'network_error' || applicationError?.code === 'timeout')
                    && ' Повторите отправку: тот же ключ попытки уже сохранён.'}
                </Alert>
              )}
              {applicationError?.code === 'resume_required' && (
                <Button component={Link} to="/resume" onClick={closeApplication} sx={{ alignSelf: 'flex-start' }}>
                  Перейти к резюме
                </Button>
              )}
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 3 }}>
            <Button onClick={closeApplication} disabled={apply.isPending}>Отмена</Button>
            {!terminalError && (
              <Button type="submit" variant="contained" disabled={apply.isPending}>
                {apply.isPending ? 'Отправляем…' : apply.isError ? 'Повторить отправку' : 'Отправить отклик'}
              </Button>
            )}
          </DialogActions>
        </Box>
      </Dialog>
    </Stack>
  )
}
