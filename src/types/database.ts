export interface User {
  id: string
  email: string
  name: string
  role: 'user' | 'admin' | 'superadmin'
  created_at: string
}

export interface Category {
  id: string
  user_id: string
  name: string
  description?: string
  created_at: string
  updated_at: string
}

export interface ItemClass {
  id: string
  user_id: string
  category_id: string
  name: string
  description?: string
  created_at: string
  updated_at: string
}

export interface Location {
  id: string
  user_id: string
  name: string
  description?: string
  created_at: string
  updated_at: string
}

export interface Item {
  id: string
  user_id: string
  category_id: string
  class_id: string
  location_id: string
  name: string
  description?: string
  quantity: number
  minimum_stock: number
  unit: string
  item_number?: string
  created_at: string
  updated_at: string
}

export interface Borrower {
  id: string
  user_id: string
  name: string
  contact_number?: string
  email?: string
  created_at: string
}

export interface BorrowTransaction {
  id: string
  user_id: string
  borrower_id: string
  item_id: string
  quantity_borrowed: number
  borrow_date: string
  return_date?: string
  status: 'borrowed' | 'returned'
  notes?: string
  created_at: string
  updated_at: string
}

export interface ItemGiveaway {
  id: string
  user_id: string
  person_name: string
  contact_number: string
  item_id: string
  quantity: number
  date_requested: string
  date_given: string
  notes?: string
  created_at: string
}

export interface Transaction {
  id: string
  user_id: string
  type: 'borrow' | 'return' | 'giveaway'
  item_id: string
  quantity: number
  reference_id?: string
  person_name?: string
  transaction_date: string
  created_at: string
}
