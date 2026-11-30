/**
 * Wrapper around fetch that:
 * - Attaches Authorization header from localStorage
 * - Dispatches 'auth:expired' event on 401 so AuthContext can logout
 */
export async function apiFetch(url, options = {}) {
  const token = localStorage.getItem('authorization')
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
    ...(token ? { Authorization: token } : {}),
  }

  const res = await fetch(url, { ...options, headers })

  if (res.status === 401) {
    window.dispatchEvent(new CustomEvent('auth:expired'))
  }

  return res
}
