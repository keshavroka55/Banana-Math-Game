import { request } from './api'


// Every call below is protected on the SERVER by: valid token + role "admin".

// GET /api/admin/stats
export const getStats = () => request('/api/admin/stats')

// GET /api/admin/users?search=&page=  -> { users, page, pageSize, total }
export const getUsers = ({ search = '', page = 1 } = {}) =>
  request(`/api/admin/users?search=${encodeURIComponent(search)}&page=${page}`)

// GET /api/admin/games?page=  -> { games, page, pageSize, total }
export const getGames = ({ page = 1 } = {}) => request(`/api/admin/games?page=${page}`)

// POST /api/auth/register-admin (existing endpoint, admin only)
export const createAdmin = ({ name, email, password }) =>
  request('/api/auth/register-admin', { method: 'POST', body: { name, email, password } })


// PATCH /api/admin/users/:id/role    -> { user }   (role: "player" | "admin")
export const changeUserRole = (id, role) =>
  request(`/api/admin/users/${id}/role`, { method: 'PATCH', body: { role } })

// PATCH /api/admin/users/:id/status  -> { user }   (isActive: true | false)
export const setUserActive = (id, isActive) =>
  request(`/api/admin/users/${id}/status`, { method: 'PATCH', body: { isActive } })
