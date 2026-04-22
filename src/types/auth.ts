export interface Department {
  id: string
  name: string
  description?: string
  created_at: string
  updated_at: string
}

export interface AuthUser {
  id: string
  email: string
  name: string
  contact_number: string
  department_id: string
  role: 'user' | 'admin' | 'superadmin'
  status: 'active' | 'suspended' | 'banned'
  created_at: string
  updated_at: string
}

export interface LoginCredentials {
  email: string
  password: string
}

export interface RegisterCredentials {
  name: string
  contact_number: string
  email: string
  department_id: string
  password: string
  confirm_password: string
}
