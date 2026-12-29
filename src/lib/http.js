import axios from 'axios'
import { handleHttpError } from './errorHandler.js'

export const api_base_url = import.meta.env.VITE_API_BASE_URL

export function pathWithId(template, id) {
  return template.replace('{id}', encodeURIComponent(id))
}

export const api_http = axios.create({
  baseURL: api_base_url,
  headers: {
    'Content-Type': 'application/json',
  },
})

api_http.interceptors.response.use(
  (response) => response,
  (error) => {
    if (typeof window !== 'undefined') handleHttpError(error)
    return Promise.reject(error)
  },
)

export const auth_http = axios.create({
  baseURL: api_base_url,
  headers: {
    'Content-Type': 'application/json',
  },
})

