import { Alert, Button, Stack, Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { Link, Navigate, Outlet } from 'react-router'
import { getCurrentUser } from '../shared/api/auth'
import type { UserRole } from '../shared/api/auth'

interface RequireRoleProps {
  role: UserRole
}

export function RequireRole({ role }: RequireRoleProps) {
  const currentUser = useQuery({
    queryKey: ['current-user'],
    queryFn: getCurrentUser,
    retry: false,
    staleTime: 30_000,
  })

  if (currentUser.isPending) {
    return <Typography color="text.secondary">Проверка сессии…</Typography>
  }

  if (!currentUser.data) {
    return <Navigate to="/auth" replace />
  }

  if (currentUser.data.role !== role) {
    const roleLabel = role === 'Candidate' ? 'соискателя' : 'работодателя'
    return (
      <Stack spacing={2} sx={{ maxWidth: 560 }}>
        <Alert severity="warning">Этот раздел доступен только для роли {roleLabel}.</Alert>
        <Button component={Link} to="/" variant="outlined" sx={{ alignSelf: 'flex-start' }}>
          На главную
        </Button>
      </Stack>
    )
  }

  return <Outlet key={currentUser.data.id} />
}
