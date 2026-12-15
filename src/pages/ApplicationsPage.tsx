import { useRef, useState } from 'react'
import { Alert, Button, Chip, CircularProgress, Paper, Stack, Typography } from '@mui/material'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getMyApplications, getMyCredits, withdrawApplication } from '../shared/api/applications'
import type { ApplicationStatus, JobApplication } from '../shared/api/applications'

const labels: Record<ApplicationStatus, string> = {
  Submitted: 'Отправлен', Viewed: 'Просмотрен', Invited: 'Приглашение', Rejected: 'Отказ', Withdrawn: 'Отозван',
}

export function ApplicationsPage() {
  const queryClient = useQueryClient()
  const withdrawingIdsRef = useRef(new Set<string>())
  const [withdrawingIds, setWithdrawingIds] = useState<Set<string>>(new Set())
  const applications = useQuery({ queryKey: ['applications'], queryFn: getMyApplications, retry: false })
  const credits = useQuery({ queryKey: ['credits'], queryFn: getMyCredits, retry: false })
  const withdraw = useMutation({
    mutationFn: withdrawApplication,
    onSuccess: updated => queryClient.setQueryData<JobApplication[]>(['applications'], current =>
      current?.map(application => application.id === updated.id ? updated : application)),
    onSettled: (_data, _error, applicationId) => {
      withdrawingIdsRef.current.delete(applicationId)
      setWithdrawingIds(new Set(withdrawingIdsRef.current))
    },
  })
  const withdrawById = (applicationId: string) => {
    if (withdrawingIdsRef.current.has(applicationId)) return
    withdrawingIdsRef.current.add(applicationId)
    setWithdrawingIds(new Set(withdrawingIdsRef.current))
    withdraw.mutate(applicationId)
  }

  return (
    <Stack spacing={3}>
      <Typography variant="h1">Мои отклики</Typography>
      {credits.isPending && <Typography color="text.secondary">Загружаем остаток откликов…</Typography>}
      {credits.isError && <Alert severity="error">Не удалось загрузить остаток откликов: {credits.error.message}</Alert>}
      {credits.data && <Alert severity="info">Осталось откликов сегодня: {credits.data.balance} из {credits.data.dailyLimit}</Alert>}
      {applications.isPending && (
        <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }} role="status">
          <CircularProgress size={24} aria-label="Загрузка откликов" />
          <Typography>Загружаем отклики…</Typography>
        </Stack>
      )}
      {applications.isError && <Alert severity="error">{applications.error.message}</Alert>}
      {withdraw.isError && <Alert severity="error">{withdraw.error.message}</Alert>}
      {!applications.isPending && applications.data?.length === 0 && <Alert severity="info">Вы ещё не отправили ни одного отклика.</Alert>}
      {applications.data?.map(application => (
        <Paper key={application.id} variant="outlined" sx={{ p: 3 }}>
          <Stack spacing={1.5} sx={{ alignItems: 'flex-start' }}>
            <Chip label={labels[application.status]} color={application.status === 'Invited' ? 'success' : application.status === 'Rejected' ? 'error' : 'default'} />
            <Typography variant="h2">{application.vacancyTitle}</Typography>
            <Typography variant="body2" color="text.secondary">Отправлен {new Date(application.submittedAt).toLocaleString('ru-RU')}</Typography>
            {!['Rejected', 'Withdrawn'].includes(application.status) && (
              <Button variant="outlined" color="error" onClick={() => withdrawById(application.id)} disabled={withdrawingIds.has(application.id)}>
                {withdrawingIds.has(application.id) ? 'Отзываем…' : 'Отозвать отклик'}
              </Button>
            )}
          </Stack>
        </Paper>
      ))}
    </Stack>
  )
}
