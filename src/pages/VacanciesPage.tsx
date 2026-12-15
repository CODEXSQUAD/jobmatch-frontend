import { useState } from 'react'
import { Alert, Box, Button, Chip, CircularProgress, MenuItem, Pagination, Paper, Stack, TextField, Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { getVacancies } from '../shared/api/vacancies'
import type { VacancySummary, WorkFormat } from '../shared/api/vacancies'
import { applyToVacancy, getMyCredits } from '../shared/api/applications'
import type { CurrentUser } from '../shared/api/auth'
import { useMutation, useQueryClient } from '@tanstack/react-query'

const formats: Record<WorkFormat, string> = { Office: 'Офис', Remote: 'Удалённо', Hybrid: 'Гибрид' }
const money = new Intl.NumberFormat('ru-RU')
const pageSize = 3

function salary({ salaryFrom, salaryTo }: VacancySummary) {
  if (salaryFrom != null && salaryTo != null) return `${money.format(salaryFrom)}–${money.format(salaryTo)} ₽ / месяц`
  if (salaryFrom != null) return `от ${money.format(salaryFrom)} ₽ / месяц`
  if (salaryTo != null) return `до ${money.format(salaryTo)} ₽ / месяц`
  return 'Зарплата не указана'
}

export function VacanciesPage() {
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [q, setQ] = useState('')
  const [city, setCity] = useState('')
  const [workFormat, setWorkFormat] = useState<WorkFormat | ''>('')
  const currentUser = queryClient.getQueryData<CurrentUser | null>(['current-user'])
  const vacancies = useQuery({
    queryKey: ['vacancies', { q, city, workFormat, page, pageSize }],
    queryFn: ({ signal }) => getVacancies({ q, city, workFormat, page, pageSize }, signal),
    networkMode: 'always',
    retry: false,
  })
  const credits = useQuery({
    queryKey: ['credits'], queryFn: getMyCredits, enabled: currentUser?.role === 'Candidate', retry: false,
  })
  const apply = useMutation({
    mutationFn: (vacancyId: string) => applyToVacancy(vacancyId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['credits'] })
      void queryClient.invalidateQueries({ queryKey: ['applications'] })
    },
  })
  const filtersActive = Boolean(q.trim() || city.trim() || workFormat)
  const resetFilters = () => {
    setQ('')
    setCity('')
    setWorkFormat('')
    setPage(1)
  }

  return (
    <Stack spacing={3}>
      <Typography variant="h1">Вакансии</Typography>
      <Typography color="text.secondary">Опубликованные вакансии работодателей. В учебном окружении используются вымышленные компании и предложения.</Typography>
      {credits.data && <Alert severity="info">Осталось откликов сегодня: {credits.data.balance} из {credits.data.dailyLimit}</Alert>}
      {apply.isSuccess && <Alert severity="success">Отклик отправлен. Работодатель увидит снимок текущего резюме.</Alert>}
      {apply.isError && <Alert severity="error">{apply.error.message}</Alert>}
      <Paper component="section" aria-label="Поиск и фильтры вакансий" variant="outlined" sx={{ p: { xs: 2, md: 3 } }}>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: '2fr 1fr 1fr auto' }, gap: 2, alignItems: 'start' }}>
          <TextField label="Поиск по названию" value={q} onChange={event => { setQ(event.target.value); setPage(1) }}
            slotProps={{ htmlInput: { maxLength: 200 } }} />
          <TextField label="Город" value={city} onChange={event => { setCity(event.target.value); setPage(1) }}
            slotProps={{ htmlInput: { maxLength: 120 } }} />
          <TextField select label="Формат работы" value={workFormat}
            onChange={event => { setWorkFormat(event.target.value as WorkFormat | ''); setPage(1) }}>
            <MenuItem value="">Любой формат</MenuItem>
            {Object.entries(formats).map(([value, label]) => <MenuItem key={value} value={value}>{label}</MenuItem>)}
          </TextField>
          <Button variant="outlined" onClick={resetFilters} disabled={!filtersActive} sx={{ minHeight: 56 }}>Сбросить</Button>
        </Box>
      </Paper>
      <Box aria-live="polite" aria-busy={vacancies.isFetching}>
        {vacancies.isFetching ? (
          <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }} role="status">
            <CircularProgress size={24} aria-label="Загрузка вакансий" />
            <Typography>Загружаем вакансии…</Typography>
          </Stack>
        ) : vacancies.isError ? (
          <Stack spacing={2} sx={{ alignItems: 'flex-start' }}>
            <Alert severity="error">{vacancies.error.message}</Alert>
            <Button variant="outlined" onClick={() => void vacancies.refetch()}>Повторить загрузку</Button>
          </Stack>
        ) : vacancies.data?.items.length === 0 ? (
          <Alert severity="info">
            {filtersActive ? 'По заданным параметрам вакансии не найдены.' : 'На этой странице пока нет вакансий.'}
          </Alert>
        ) : (
          <Stack spacing={2}>
            {vacancies.data?.items.map(vacancy => (
              <Paper component="article" key={vacancy.id} variant="outlined" sx={{ p: { xs: 3, md: 4 } }}>
                <Typography variant="h2" gutterBottom>{vacancy.title}</Typography>
                <Typography sx={{ mb: 1 }}>{salary(vacancy)}</Typography>
                <Typography color="text.secondary" sx={{ mb: 2 }}>{vacancy.company.name} · {vacancy.city}</Typography>
                <Chip label={formats[vacancy.workFormat]} size="small" variant="outlined" />
                <Stack direction="row" spacing={1.5} useFlexGap sx={{ mt: 2, flexWrap: 'wrap' }}>
                  <Button component={Link} to={`/vacancies/${vacancy.id}`} variant="outlined">Подробнее</Button>
                  {currentUser?.role === 'Candidate' && (
                    <Button variant="contained" onClick={() => apply.mutate(vacancy.id)} disabled={apply.isPending && apply.variables === vacancy.id}>
                      {apply.isPending && apply.variables === vacancy.id ? 'Отправляем…' : 'Откликнуться'}
                    </Button>
                  )}
                </Stack>
              </Paper>
            ))}
          </Stack>
        )}
      </Box>
      {vacancies.data && !vacancies.isError && !vacancies.isFetching && vacancies.data.totalPages > 1 && (
        <Pagination count={vacancies.data.totalPages} page={page} onChange={(_event, value) => setPage(value)}
          sx={{ '& .MuiPagination-ul': { flexWrap: 'wrap', rowGap: 1 } }}
          getItemAriaLabel={(type, value) => type === 'page' ? `Страница ${value}` : type === 'next' ? 'Следующая страница' : 'Предыдущая страница'} />
      )}
    </Stack>
  )
}
