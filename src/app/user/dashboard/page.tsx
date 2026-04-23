'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Plus, Package, Users, TrendingUp, Download, ArrowUpDown, Search, Filter, AlertTriangle, LogOut, Bell, Settings, Menu, Home, BarChart3, FileText, Edit, Trash2, CheckCircle, XCircle, Save } from 'lucide-react'
import { Category, ItemClass, Location, Item, Borrower, BorrowTransaction, ItemGiveaway } from '@/types/database'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'

export default function UserDashboard() {
  const { user: authUser, loading: authLoading, error: authError, signOut } = useAuth('user')
  
  // All React hooks must be called before any conditional returns
  const [isLoading, setIsLoading] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [error, setError] = useState('')
  
  // Success modal state
  const [successModal, setSuccessModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    type: 'success' as 'success' | 'error' | 'warning'
  })
  
  // Success modal helper
  const showSuccessModal = (title: string, message: string, type: 'success' | 'error' | 'warning' = 'success') => {
    setSuccessModal({ isOpen: true, title, message, type })
    setTimeout(() => {
      setSuccessModal({ isOpen: false, title: '', message: '', type: 'success' })
    }, 3000)
  }
  
  // Database state
  const [categories, setCategories] = useState<Category[]>([])
  const [itemClasses, setItemClasses] = useState<ItemClass[]>([])
  const [locations, setLocations] = useState<Location[]>([])
  const [items, setItems] = useState<Item[]>([])
  const [borrowers, setBorrowers] = useState<Borrower[]>([])
  const [borrowTransactions, setBorrowTransactions] = useState<BorrowTransaction[]>([])
  const [itemGiveaways, setItemGiveaways] = useState<ItemGiveaway[]>([])

  const [activeTab, setActiveTab] = useState('inventory')
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const [filterType, setFilterType] = useState('all')
  const [filterItem, setFilterItem] = useState('')
  const [isCategoryDialogOpen, setIsCategoryDialogOpen] = useState(false)
  const [isClassDialogOpen, setIsClassDialogOpen] = useState(false)
  const [isLocationDialogOpen, setIsLocationDialogOpen] = useState(false)
  const [isItemDialogOpen, setIsItemDialogOpen] = useState(false)
  const [isBorrowerDialogOpen, setIsBorrowerDialogOpen] = useState(false)
  const [isBorrowDialogOpen, setIsBorrowDialogOpen] = useState(false)
  const [isGiveawayDialogOpen, setIsGiveawayDialogOpen] = useState(false)

  const [newCategory, setNewCategory] = useState({ name: '', description: '' })
  const [newClass, setNewClass] = useState({ name: '', description: '', category_id: '' })
  const [newLocation, setNewLocation] = useState({ name: '', description: '' })
  const [newItem, setNewItem] = useState({ name: '', description: '', quantity: 0, minimum_stock: 0, unit: '', category_id: '', class_id: '', location_id: '', item_number: '' })
  const [newBorrower, setNewBorrower] = useState({ name: '', contact_number: '', email: '' })
  const [newBorrow, setNewBorrow] = useState({ borrower_name: '', borrower_contact: '', item_id: '', quantity: 1 })
  const [newGiveaway, setNewGiveaway] = useState({ person_name: '', contact_number: '', item_id: '', quantity: 1, date_requested: '', date_given: '' })
  
  // Edit states
  const [editingItem, setEditingItem] = useState<Item | null>(null)
  const [editingCategory, setEditingCategory] = useState<Category | null>(null)
  const [editingLocation, setEditingLocation] = useState<Location | null>(null)
  const [isEditItemDialogOpen, setIsEditItemDialogOpen] = useState(false)
  const [isEditCategoryDialogOpen, setIsEditCategoryDialogOpen] = useState(false)
  const [isEditLocationDialogOpen, setIsEditLocationDialogOpen] = useState(false)

  // Fetch data from Supabase - must be called before conditional returns
  useEffect(() => {
    if (!authUser) return // Don't fetch data if user is not authenticated
    
    const fetchData = async () => {
      setIsLoading(true)
      setError('')

      try {
        // Get current user
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
          setError('User not authenticated')
          setIsLoading(false)
          return
        }

        // Fetch all data in parallel
        const [
          categoriesData,
          itemClassesData,
          locationsData,
          itemsData,
          borrowersData,
          borrowTransactionsData,
          itemGiveawaysData
        ] = await Promise.all([
          supabase.from('categories').select('*').eq('user_id', user.id).order('created_at'),
          supabase.from('item_classes').select('*').eq('user_id', user.id).order('created_at'),
          supabase.from('locations').select('*').eq('user_id', user.id).order('created_at'),
          supabase.from('items').select('*').eq('user_id', user.id).order('created_at'),
          supabase.from('borrowers').select('*').eq('user_id', user.id).order('created_at'),
          supabase.from('borrow_transactions').select('*').eq('user_id', user.id).order('created_at'),
          supabase.from('item_giveaways').select('*').eq('user_id', user.id).order('created_at')
        ])

        setCategories(categoriesData.data || [])
        setItemClasses(itemClassesData.data || [])
        setLocations(locationsData.data || [])
        setItems(itemsData.data || [])
        setBorrowers(borrowersData.data || [])
        setBorrowTransactions(borrowTransactionsData.data || [])
        setItemGiveaways(itemGiveawaysData.data || [])

      } catch (err) {
        console.error('Error fetching data:', err)
        setError('Failed to load data')
      } finally {
        setIsLoading(false)
      }
    }

    fetchData()
  }, [authUser])

  // Show loading state only on initial authentication check, not on page refresh
  if (authLoading && !authUser) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-black text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-lg font-medium">Authenticating...</p>
        </div>
      </div>
    )
  }

  // Show error state if authentication fails
  if (authError) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-black text-center">
          <p className="mb-4 text-lg">{authError}</p>
          <Button onClick={() => window.location.href = '/login'} className="bg-blue-500 text-white hover:bg-blue-600">
            Go to Login
          </Button>
        </div>
      </div>
    )
  }

  // Filter data based on search term
  const filteredItems = items.filter(item => 
    item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.description?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  // Enhanced filtering for Borrowers
  const filteredBorrowers = borrowers.filter(borrower => {
    const matchesSearch = searchTerm === '' || 
      borrower.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      borrower.contact_number?.toLowerCase().includes(searchTerm.toLowerCase())
    
    const matchesItemFilter = filterItem === '' || 
      borrowTransactions.some(t => 
        t.borrower_id === borrower.id && 
        items.find(i => i.id === t.item_id)?.name.toLowerCase().includes(filterItem.toLowerCase())
      )
    
    return matchesSearch && matchesItemFilter
  })

  // Enhanced filtering for Transactions
  const filteredTransactions = [...borrowTransactions, ...itemGiveaways].filter(transaction => {
    const matchesSearch = searchTerm === '' || 
      transaction.id.toLowerCase().includes(searchTerm.toLowerCase())
    
    let itemName = ''
    if ('borrower_id' in transaction) {
      // Borrow transaction
      itemName = items.find(i => i.id === transaction.item_id)?.name || ''
    } else {
      // Giveaway transaction
      itemName = items.find(i => i.id === transaction.item_id)?.name || ''
    }
    
    const matchesItemFilter = filterItem === '' || 
      itemName.toLowerCase().includes(filterItem.toLowerCase())
    
    const matchesTypeFilter = filterType === 'all' || 
      (filterType === 'borrow' && 'borrower_id' in transaction) ||
      (filterType === 'giveaway' && !('borrower_id' in transaction))
    
    return matchesSearch && matchesItemFilter && matchesTypeFilter
  })

  const stats = {
    totalItems: items.length,
    lowStock: items.filter(item => item.quantity <= item.minimum_stock).length,
    borrowedItems: borrowTransactions.filter(t => t.status === 'borrowed').length,
    totalTransactions: borrowTransactions.length + itemGiveaways.length
  }

  // Enhanced CSV download for different tabs
  const downloadCSV = () => {
    let csvContent: string[][] = []
    let filename = ''
    
    if (activeTab === 'inventory') {
      csvContent = [
        ['Item Name', 'SN / Item Number', 'Category', 'Class', 'Location', 'Quantity', 'Unit', 'Minimum Stock', 'Status'],
        ...filteredItems.map(item => [
          item.name,
          item.item_number || 'N/A',
          categories.find(c => c.id === item.category_id)?.name || 'Uncategorized',
          itemClasses.find(c => c.id === item.class_id)?.name || 'Unclassified',
          locations.find(l => l.id === item.location_id)?.name || 'Unlocated',
          item.quantity.toString(),
          item.unit,
          item.minimum_stock.toString(),
          item.quantity <= item.minimum_stock ? 'Low Stock' : 'In Stock'
        ])
      ]
      filename = `inventory_${new Date().toISOString().split('T')[0]}.csv`
    } else if (activeTab === 'borrowers') {
      csvContent = [
        ['Borrower Name', 'Contact Number', 'Item', 'Quantity', 'Borrow Date', 'Status'],
        ...borrowTransactions.filter(t => t.status === 'borrowed').map(transaction => {
          const borrower = borrowers.find(b => b.id === transaction.borrower_id)
          const item = items.find(i => i.id === transaction.item_id)
          return [
            borrower?.name || 'Unknown',
            borrower?.contact_number || 'N/A',
            item?.name || 'Unknown',
            transaction.quantity_borrowed.toString(),
            new Date(transaction.borrow_date).toLocaleDateString(),
            'Borrowed'
          ]
        })
      ]
      filename = `borrowers_${new Date().toISOString().split('T')[0]}.csv`
    } else if (activeTab === 'transactions') {
      const allTransactions = [
        ...borrowTransactions.map(t => ({
          type: 'Borrow',
          person: borrowers.find(b => b.id === t.borrower_id)?.name || 'Unknown',
          item: items.find(i => i.id === t.item_id)?.name || 'Unknown',
          quantity: t.quantity_borrowed,
          date: t.borrow_date,
          status: t.status === 'borrowed' ? 'Borrowed' : `Returned (${t.return_date})`
        })),
        ...itemGiveaways.map(g => ({
          type: 'Giveaway',
          person: g.person_name,
          item: items.find(i => i.id === g.item_id)?.name || 'Unknown',
          quantity: g.quantity,
          date: g.date_given,
          status: 'Given'
        }))
      ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      
      csvContent = [
        ['Type', 'Person', 'Item', 'Quantity', 'Date', 'Status'],
        ...allTransactions.map(t => [
          t.type,
          t.person,
          t.item,
          t.quantity.toString(),
          new Date(t.date).toLocaleDateString(),
          t.status
        ])
      ]
      filename = `transactions_${new Date().toISOString().split('T')[0]}.csv`
    }
    
    const csvString = csvContent.map(row => row.join(',')).join('\n')
    const blob = new Blob([csvString], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
    showSuccessModal('Export Successful', `Your ${activeTab} data has been exported to CSV`)
  }

  // Enhanced PDF download
  const downloadPDF = () => {
    let content = ''
    let filename = ''
    
    if (activeTab === 'inventory') {
      content = `Bulan Inventory System - Inventory Report\nGenerated: ${new Date().toLocaleDateString()}\n\n` +
        `Total Items: ${filteredItems.length}\n` +
        `Low Stock Items: ${filteredItems.filter(item => item.quantity <= item.minimum_stock).length}\n\n` +
        filteredItems.map(item => 
          `${item.name} (${item.item_number || 'N/A'})\n` +
          `  Category: ${categories.find(c => c.id === item.category_id)?.name || 'Uncategorized'}\n` +
          `  Class: ${itemClasses.find(c => c.id === item.class_id)?.name || 'Unclassified'}\n` +
          `  Location: ${locations.find(l => l.id === item.location_id)?.name || 'Unlocated'}\n` +
          `  Quantity: ${item.quantity} ${item.unit}\n` +
          `  Status: ${item.quantity <= item.minimum_stock ? 'Low Stock' : 'In Stock'}\n`
        ).join('\n')
      filename = `inventory_${new Date().toISOString().split('T')[0]}.txt`
    } else if (activeTab === 'borrowers') {
      content = `Bulan Inventory System - Borrowers Report\nGenerated: ${new Date().toLocaleDateString()}\n\n` +
        `Active Borrowed Items: ${borrowTransactions.filter(t => t.status === 'borrowed').length}\n\n` +
        borrowTransactions.filter(t => t.status === 'borrowed').map(transaction => {
          const borrower = borrowers.find(b => b.id === transaction.borrower_id)
          const item = items.find(i => i.id === transaction.item_id)
          return `${borrower?.name || 'Unknown'}\n` +
            `  Contact: ${borrower?.contact_number || 'N/A'}\n` +
            `  Item: ${item?.name || 'Unknown'}\n` +
            `  Quantity: ${transaction.quantity_borrowed}\n` +
            `  Borrow Date: ${new Date(transaction.borrow_date).toLocaleDateString()}\n`
        }).join('\n')
      filename = `borrowers_${new Date().toISOString().split('T')[0]}.txt`
    } else if (activeTab === 'transactions') {
      const allTransactions = [
        ...borrowTransactions.map(t => ({
          type: 'Borrow',
          person: borrowers.find(b => b.id === t.borrower_id)?.name || 'Unknown',
          item: items.find(i => i.id === t.item_id)?.name || 'Unknown',
          quantity: t.quantity_borrowed,
          date: t.borrow_date,
          status: t.status === 'borrowed' ? 'Borrowed' : `Returned (${t.return_date})`
        })),
        ...itemGiveaways.map(g => ({
          type: 'Giveaway',
          person: g.person_name,
          item: items.find(i => i.id === g.item_id)?.name || 'Unknown',
          quantity: g.quantity,
          date: g.date_given,
          status: 'Given'
        }))
      ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      
      content = `Bulan Inventory System - Transaction History\nGenerated: ${new Date().toLocaleDateString()}\n\n` +
        `Total Transactions: ${allTransactions.length}\n\n` +
        allTransactions.map(t => 
          `${t.type} - ${t.person}\n` +
          `  Item: ${t.item}\n` +
          `  Quantity: ${t.quantity}\n` +
          `  Date: ${new Date(t.date).toLocaleDateString()}\n` +
          `  Status: ${t.status}\n`
        ).join('\n')
      filename = `transactions_${new Date().toISOString().split('T')[0]}.txt`
    }
    
    const blob = new Blob([content], { type: 'text/plain' })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
    showSuccessModal('Export Successful', `Your ${activeTab} data has been exported to PDF (Text format)`)
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Success Modal */}
      {successModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className={`bg-white rounded-2xl p-6 max-w-md mx-4 shadow-2xl transform transition-all duration-300 border-2 ${
            successModal.type === 'success' ? 'border-blue-500' : 
            successModal.type === 'error' ? 'border-orange-500' : 'border-orange-400'
          }`}>
            <div className="flex items-center space-x-3 mb-4">
              {successModal.type === 'success' && <CheckCircle className="h-8 w-8 text-blue-500" />}
              {successModal.type === 'error' && <XCircle className="h-8 w-8 text-orange-500" />}
              {successModal.type === 'warning' && <AlertTriangle className="h-8 w-8 text-orange-400" />}
              <div>
                <h3 className="text-lg font-bold text-black">{successModal.title}</h3>
                <p className="text-gray-600">{successModal.message}</p>
              </div>
            </div>
            <div className="flex justify-end">
              <Button 
                onClick={() => setSuccessModal({ isOpen: false, title: '', message: '', type: 'success' })}
                className={`
                  ${successModal.type === 'success' ? 'bg-blue-500 hover:bg-blue-600' : 
                  successModal.type === 'error' ? 'bg-orange-500 hover:bg-orange-600' : 'bg-orange-400 hover:bg-orange-500'
                } text-white`}
              >
                OK
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <header className="bg-black border-b border-gray-200">
        <div className="px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center">
              <Button
                variant="ghost"
                size="sm"
                className="lg:hidden text-white hover:bg-gray-800"
                onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              >
                <Menu className="h-5 w-5" />
              </Button>
              <div className="flex items-center ml-4 lg:ml-0">
                <img 
                  src="/image/bulan-logo.png" 
                  alt="Bulan Inventory Logo" 
                  className="h-8 w-auto mr-3"
                />
                <h1 className="text-xl font-bold text-white">Bulan Inventory</h1>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <Button variant="ghost" size="sm" className="text-white hover:bg-gray-800">
                <Bell className="h-5 w-5" />
              </Button>
              <Button variant="ghost" size="sm" className="text-white hover:bg-gray-800">
                <Settings className="h-5 w-5" />
              </Button>
              <Button 
                variant="ghost" 
                size="sm" 
                className="text-white hover:bg-gray-800"
                onClick={() => {
                  signOut()
                  showSuccessModal('Logged Out', 'You have been successfully logged out')
                }}
              >
                <LogOut className="h-5 w-5" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Sidebar */}
        <aside className={`${isSidebarOpen ? 'block' : 'hidden'} lg:block w-64 bg-gray-100 border-r border-gray-300 min-h-screen flex flex-col`}>
          <nav className="p-4 space-y-2 flex-1">
            {[
              { id: 'inventory', label: 'Inventory', icon: Package },
              { id: 'borrowers', label: 'Borrowers', icon: Users },
              { id: 'transactions', label: 'Transactions', icon: FileText },
              { id: 'analytics', label: 'Analytics', icon: BarChart3 },
            ].map((item) => (
              <Button
                key={item.id}
                variant={activeTab === item.id ? 'default' : 'ghost'}
                className={`w-full justify-start transition-all duration-200 ${
                  activeTab === item.id 
                    ? 'bg-blue-500 text-white shadow-lg' 
                    : 'text-black hover:bg-gray-200'
                }`}
                onClick={() => setActiveTab(item.id)}
              >
                <item.icon className="h-4 w-4 mr-3" />
                {item.label}
              </Button>
            ))}
          </nav>
          
          {/* Sidebar Footer */}
          <div className="p-4 border-t border-gray-300 bg-gray-200">
            <div className="text-center text-black text-xs">
              <p className="font-semibold">Developed by JOHN LLOYD L. GRACILLA @ 2026</p>
              <p className="mt-1">Bulan Inventory Management System</p>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-6 overflow-auto">

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="border-2 border-blue-500 bg-white text-black shadow-xl transform hover:scale-105 transition-all duration-200">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-black">Total Items</CardTitle>
              <Package className="h-5 w-5 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-black">{stats.totalItems}</div>
            </CardContent>
          </Card>
          <Card className="border-2 border-orange-500 bg-white text-black shadow-xl transform hover:scale-105 transition-all duration-200">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-black">Low Stock Alert</CardTitle>
              <AlertTriangle className="h-5 w-5 text-orange-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-black">{stats.lowStock}</div>
            </CardContent>
          </Card>
          <Card className="border-2 border-blue-500 bg-white text-black shadow-xl transform hover:scale-105 transition-all duration-200">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-black">Borrowed Items</CardTitle>
              <Users className="h-5 w-5 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-black">{stats.borrowedItems}</div>
            </CardContent>
          </Card>
          <Card className="border-2 border-orange-500 bg-white text-black shadow-xl transform hover:scale-105 transition-all duration-200">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-black">Total Transactions</CardTitle>
              <ArrowUpDown className="h-5 w-5 text-orange-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-black">{stats.totalTransactions}</div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <Card className="border-2 border-gray-300 bg-white shadow-2xl rounded-2xl">
          {/* Search Bar */}
          <div className="p-6 border-b border-gray-300">
            <div className="flex items-center space-x-4">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  type="text"
                  placeholder={`Search ${activeTab}...`}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 border-2 border-gray-300 focus:border-blue-500 rounded-lg bg-white text-black"
                />
              </div>
              
              {/* Additional filters for Borrowers and Transactions */}
              {(activeTab === 'borrowers' || activeTab === 'transactions') && (
                <>
                  <select
                    value={filterItem}
                    onChange={(e) => setFilterItem(e.target.value)}
                    className="px-3 py-2 border-2 border-gray-300 focus:border-blue-500 rounded-lg bg-white text-black"
                  >
                    <option value="">All Items</option>
                    {items.map(item => (
                      <option key={item.id} value={item.name}>{item.name}</option>
                    ))}
                  </select>
                  
                  {activeTab === 'transactions' && (
                    <select
                      value={filterType}
                      onChange={(e) => setFilterType(e.target.value)}
                      className="px-3 py-2 border-2 border-gray-300 focus:border-blue-500 rounded-lg bg-white text-black"
                    >
                      <option value="all">All Types</option>
                      <option value="borrow">Borrow</option>
                      <option value="giveaway">Giveaway</option>
                    </select>
                  )}
                </>
              )}
              
              <Button variant="outline" className="flex items-center space-x-2 border-gray-300 hover:bg-gray-100 text-black">
                <Filter className="h-4 w-4" />
                <span>Filter</span>
              </Button>
              <Button 
                variant="outline" 
                className="flex items-center space-x-2 border-gray-300 hover:bg-gray-100 text-black"
                onClick={downloadCSV}
              >
                <Download className="h-4 w-4" />
                <span>Export CSV</span>
              </Button>
              <Button 
                variant="outline" 
                className="flex items-center space-x-2 border-gray-300 hover:bg-gray-100 text-black"
                onClick={downloadPDF}
              >
                <Download className="h-4 w-4" />
                <span>Export PDF</span>
              </Button>
            </div>
          </div>

          <div className="p-6">
            {activeTab === 'inventory' && (
              <div className="space-y-6">
                <div className="flex justify-between items-center">
                  <h2 className="text-xl font-semibold">Inventory Management</h2>
                  <div className="space-x-2">
                    <Dialog open={isCategoryDialogOpen} onOpenChange={setIsCategoryDialogOpen}>
                      <DialogTrigger asChild>
                        <Button className="bg-blue-500 hover:bg-blue-600 text-white shadow-lg">
                          <Plus className="h-4 w-4 mr-2" />
                          Add Category
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="border-0 shadow-2xl">
                        <DialogHeader className="bg-blue-500 text-white rounded-t-lg p-6 -m-6 mb-4">
                          <DialogTitle className="text-xl font-bold">Add Category</DialogTitle>
                          <DialogDescription className="text-white/90">Create a new category for your items</DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4">
                          <Input
                            placeholder="Category name"
                            value={newCategory.name}
                            onChange={(e) => setNewCategory({ ...newCategory, name: e.target.value })}
                            className="border-2 border-gray-300 focus:border-blue-500 rounded-lg"
                          />
                          <Input
                            placeholder="Description (optional)"
                            value={newCategory.description}
                            onChange={(e) => setNewCategory({ ...newCategory, description: e.target.value })}
                            className="border-2 border-gray-300 focus:border-blue-500 rounded-lg"
                          />
                        </div>
                        <DialogFooter>
                          <Button 
                            onClick={async () => {
                              try {
                                const { data: userData } = await supabase.auth.getUser()
                                if (!userData.user) {
                                  showSuccessModal('Error', 'You must be logged in to perform this action', 'error')
                                  return
                                }
                                
                                const { data, error } = await supabase
                                  .from('categories')
                                  .insert([{
                                    name: newCategory.name,
                                    description: newCategory.description,
                                    user_id: userData.user.id
                                  }])
                                  .select()
                                  .single()

                                if (error) throw error

                                setCategories([...categories, data])
                                setNewCategory({ name: '', description: '' })
                                setIsCategoryDialogOpen(false)
                                showSuccessModal('Category Created', `"${newCategory.name}" has been successfully added to your categories`)
                              } catch (error) {
                                console.error('Error creating category:', error)
                                showSuccessModal('Error', 'Failed to create category. Please try again.', 'error')
                              }
                            }}
                            className="bg-blue-500 hover:bg-blue-600 text-white"
                          >
                            <Save className="h-4 w-4 mr-2" />
                            Save Category
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>

                    <Dialog open={isClassDialogOpen} onOpenChange={setIsClassDialogOpen}>
                      <DialogTrigger asChild>
                        <Button variant="outline" size="sm">
                          <Plus className="h-4 w-4 mr-2" />
                          Add Class
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Add Class</DialogTitle>
                          <DialogDescription>Create a new class under a category</DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4">
                          <select 
                            className="w-full p-2 border rounded"
                            value={newClass.category_id}
                            onChange={(e) => setNewClass({ ...newClass, category_id: e.target.value })}
                          >
                            <option value="">Select Category</option>
                            {categories.map(category => (
                              <option key={category.id} value={category.id}>{category.name}</option>
                            ))}
                          </select>
                          <Input
                            placeholder="Class name"
                            value={newClass.name}
                            onChange={(e) => setNewClass({ ...newClass, name: e.target.value })}
                          />
                          <Input
                            placeholder="Description (optional)"
                            value={newClass.description}
                            onChange={(e) => setNewClass({ ...newClass, description: e.target.value })}
                          />
                        </div>
                        <DialogFooter>
                          <Button onClick={async () => {
                            if (newClass.category_id && newClass.name) {
                              try {
                                const { data: userData } = await supabase.auth.getUser()
                                if (!userData.user) {
                                  showSuccessModal('Error', 'You must be logged in to perform this action', 'error')
                                  return
                                }
                                
                                const { data, error } = await supabase
                                  .from('item_classes')
                                  .insert([{
                                    name: newClass.name,
                                    description: newClass.description,
                                    category_id: newClass.category_id,
                                    user_id: userData.user.id
                                  }])
                                  .select()
                                  .single()

                                if (error) throw error

                                setItemClasses([...itemClasses, data])
                                setNewClass({ name: '', description: '', category_id: '' })
                                setIsClassDialogOpen(false)
                              } catch (error) {
                                console.error('Error creating class:', error)
                                setError('Failed to create class')
                              }
                            }
                          }}>Save Class</Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>

                    <Dialog open={isLocationDialogOpen} onOpenChange={setIsLocationDialogOpen}>
                      <DialogTrigger asChild>
                        <Button variant="outline" size="sm">
                          <Plus className="h-4 w-4 mr-2" />
                          Add Location
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Add Location</DialogTitle>
                          <DialogDescription>Create a new location for storing items</DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4">
                          <Input
                            placeholder="Location name"
                            value={newLocation.name}
                            onChange={(e) => setNewLocation({ ...newLocation, name: e.target.value })}
                          />
                          <Input
                            placeholder="Description (optional)"
                            value={newLocation.description}
                            onChange={(e) => setNewLocation({ ...newLocation, description: e.target.value })}
                          />
                        </div>
                        <DialogFooter>
                          <Button onClick={async () => {
                            try {
                              const { data: userData } = await supabase.auth.getUser()
                                if (!userData.user) {
                                  showSuccessModal('Error', 'You must be logged in to perform this action', 'error')
                                  return
                                }
                                
                                const { data, error } = await supabase
                                  .from('locations')
                                  .insert([{
                                    name: newLocation.name,
                                    description: newLocation.description,
                                    user_id: userData.user.id
                                  }])
                                .select()
                                .single()

                              if (error) throw error

                              setLocations([...locations, data])
                              setNewLocation({ name: '', description: '' })
                              setIsLocationDialogOpen(false)
                            } catch (error) {
                              console.error('Error creating location:', error)
                              setError('Failed to create location')
                            }
                          }}>Save Location</Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>

                    <Dialog open={isItemDialogOpen} onOpenChange={setIsItemDialogOpen}>
                      <DialogTrigger asChild>
                        <Button>
                          <Plus className="h-4 w-4 mr-2" />
                          Add Item
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Add Item</DialogTitle>
                          <DialogDescription>Add a new item to your inventory</DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4">
                          <select 
                            className="w-full p-2 border rounded"
                            value={newItem.category_id}
                            onChange={(e) => setNewItem({ ...newItem, category_id: e.target.value })}
                          >
                            <option value="">Select Category</option>
                            {categories.map(category => (
                              <option key={category.id} value={category.id}>{category.name}</option>
                            ))}
                          </select>
                          <select 
                            className="w-full p-2 border rounded"
                            value={newItem.class_id}
                            onChange={(e) => setNewItem({ ...newItem, class_id: e.target.value })}
                          >
                            <option value="">Select Class</option>
                            {itemClasses.filter(cls => cls.category_id === newItem.category_id).map(itemClass => (
                              <option key={itemClass.id} value={itemClass.id}>{itemClass.name}</option>
                            ))}
                          </select>
                          <select 
                            className="w-full p-2 border rounded"
                            value={newItem.location_id}
                            onChange={(e) => setNewItem({ ...newItem, location_id: e.target.value })}
                          >
                            <option value="">Select Location</option>
                            {locations.map(location => (
                              <option key={location.id} value={location.id}>{location.name}</option>
                            ))}
                          </select>
                          <Input
                            placeholder="Item name"
                            value={newItem.name}
                            onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                          />
                          <Input
                            placeholder="SN / Item Number"
                            value={newItem.item_number}
                            onChange={(e) => setNewItem({ ...newItem, item_number: e.target.value })}
                          />
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Quantity</label>
                            <Input
                              type="number"
                              placeholder="Enter initial quantity"
                              value={newItem.quantity}
                              onChange={(e) => setNewItem({ ...newItem, quantity: parseInt(e.target.value) || 0 })}
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Minimum Stock</label>
                            <Input
                              type="number"
                              placeholder="Alert when stock reaches this level"
                              value={newItem.minimum_stock}
                              onChange={(e) => setNewItem({ ...newItem, minimum_stock: parseInt(e.target.value) || 0 })}
                            />
                          </div>
                          <Input
                            placeholder="Unit (e.g., pcs, kg, liters)"
                            value={newItem.unit}
                            onChange={(e) => setNewItem({ ...newItem, unit: e.target.value })}
                          />
                          <Input
                            placeholder="Description (optional)"
                            value={newItem.description}
                            onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
                          />
                        </div>
                        <DialogFooter>
                          <Button onClick={async () => {
                            if (newItem.category_id && newItem.class_id && newItem.location_id && newItem.name) {
                              try {
                                const { data: userData } = await supabase.auth.getUser()
                                if (!userData.user) {
                                  showSuccessModal('Error', 'You must be logged in to perform this action', 'error')
                                  return
                                }
                                
                                const { data, error } = await supabase
                                  .from('items')
                                  .insert([{
                                    category_id: newItem.category_id,
                                    class_id: newItem.class_id,
                                    location_id: newItem.location_id,
                                    name: newItem.name,
                                    description: newItem.description,
                                    quantity: newItem.quantity,
                                    minimum_stock: newItem.minimum_stock,
                                    unit: newItem.unit,
                                    item_number: newItem.item_number,
                                    user_id: userData.user.id
                                  }])
                                  .select()
                                  .single()

                                if (error) throw error

                                setItems([...items, data])
                                setNewItem({ name: '', description: '', quantity: 0, minimum_stock: 0, unit: '', category_id: '', class_id: '', location_id: '', item_number: '' })
                                setIsItemDialogOpen(false)
                              } catch (error) {
                                console.error('Error creating item:', error)
                                setError('Failed to create item')
                              }
                            } else {
                              setError('Please fill in all required fields')
                            }
                          }}>Save Item</Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                  </div>
                </div>

                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Item Name</TableHead>
                      <TableHead>SN / Item Number</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Class</TableHead>
                      <TableHead>Location</TableHead>
                      <TableHead>Quantity</TableHead>
                      <TableHead>Unit</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredItems.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell className="font-medium">{item.name}</TableCell>
                        <TableCell>{item.item_number || 'N/A'}</TableCell>
                        <TableCell>{categories.find(c => c.id === item.category_id)?.name || 'Uncategorized'}</TableCell>
                        <TableCell>{itemClasses.find(c => c.id === item.class_id)?.name || 'Unclassified'}</TableCell>
                        <TableCell>{locations.find(l => l.id === item.location_id)?.name || 'Unlocated'}</TableCell>
                        <TableCell>{item.quantity}</TableCell>
                        <TableCell>{item.unit}</TableCell>
                        <TableCell>
                          <span className={`px-2 py-1 rounded-full text-xs ${
                            item.quantity <= item.minimum_stock 
                              ? 'bg-orange-100 text-orange-800' 
                              : 'bg-blue-100 text-blue-800'
                          }`}>
                            {item.quantity <= item.minimum_stock ? 'Low Stock' : 'In Stock'}
                          </span>
                        </TableCell>
                        <TableCell>
                          <div className="flex space-x-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setEditingItem(item)
                                setIsEditItemDialogOpen(true)
                              }}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={async () => {
                                if (confirm('Are you sure you want to delete this item?')) {
                                  try {
                                    const response = await fetch(`/api/items?id=${item.id}`, {
                                      method: 'DELETE'
                                    })
                                    
                                    if (response.ok) {
                                      setItems(items.filter(i => i.id !== item.id))
                                    } else {
                                      const error = await response.json()
                                      setError(error.error || 'Failed to delete item')
                                    }
                                  } catch (error) {
                                    setError('Failed to delete item')
                                  }
                                }
                              }}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}

            {activeTab === 'borrowers' && (
              <div className="space-y-6">
                <div className="flex justify-between items-center">
                  <h2 className="text-xl font-semibold">Borrow Management</h2>
                  <div className="space-x-2">
                    <Dialog open={isBorrowDialogOpen} onOpenChange={setIsBorrowDialogOpen}>
                      <DialogTrigger asChild>
                        <Button variant="outline">
                          <Plus className="h-4 w-4 mr-2" />
                          Record Borrow
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Record Borrow Transaction</DialogTitle>
                          <DialogDescription>Record an item being borrowed</DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4">
                          {error && (
                            <Alert className="border-red-200 bg-red-50">
                              <AlertDescription className="text-red-700">
                                {error}
                              </AlertDescription>
                            </Alert>
                          )}
                          <Input
                            placeholder="Borrower name"
                            value={newBorrow.borrower_name || ''}
                            onChange={(e) => setNewBorrow({ ...newBorrow, borrower_name: e.target.value })}
                          />
                          <Input
                            placeholder="Contact number"
                            value={newBorrow.borrower_contact || ''}
                            onChange={(e) => setNewBorrow({ ...newBorrow, borrower_contact: e.target.value })}
                          />
                          <select 
                            className="w-full p-2 border rounded"
                            value={newBorrow.item_id}
                            onChange={(e) => setNewBorrow({ ...newBorrow, item_id: e.target.value })}
                          >
                            <option value="">Select Item</option>
                            {items.map(item => (
                              <option key={item.id} value={item.id}>{item.name} (Available: {item.quantity})</option>
                            ))}
                          </select>
                          <Input
                            type="number"
                            placeholder="Quantity"
                            value={newBorrow.quantity}
                            onChange={(e) => setNewBorrow({ ...newBorrow, quantity: parseInt(e.target.value) || 1 })}
                          />
                        </div>
                        <DialogFooter>
                          <Button onClick={async () => {
                            try {
                              // Validate input
                              if (!newBorrow.borrower_name?.trim()) {
                                setError('Borrower name is required')
                                return
                              }
                              if (!newBorrow.item_id) {
                                setError('Please select an item')
                                return
                              }
                              if (!newBorrow.quantity || newBorrow.quantity < 1) {
                                setError('Quantity must be at least 1')
                                return
                              }

                              const selectedItem = items.find(i => i.id === newBorrow.item_id)
                              if (!selectedItem) {
                                setError('Selected item not found')
                                return
                              }
                              if (selectedItem.quantity < newBorrow.quantity) {
                                setError(`Insufficient stock. Available: ${selectedItem.quantity}, Requested: ${newBorrow.quantity}`)
                                return
                              }

                              // Get authenticated user
                              const { data: userData, error: userError } = await supabase.auth.getUser()
                              if (userError || !userData.user) {
                                setError('You must be logged in to perform this action')
                                return
                              }

                              // The API will handle borrower creation automatically

                              // Create borrow transaction via API
                              const response = await fetch('/api/borrow-transactions', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({
                                  borrower_name: newBorrow.borrower_name.trim(),
                                  borrower_contact: newBorrow.borrower_contact?.trim() || '',
                                  item_id: newBorrow.item_id,
                                  quantity: newBorrow.quantity,
                                  user_id: userData.user.id
                                })
                              })

                              if (!response.ok) {
                                const errorData = await response.json().catch(() => ({ error: 'Unknown server error' }))
                                const errorMessage = errorData.error || `Server error: ${response.status}`
                                setError(`Failed to record borrow: ${errorMessage}`)
                                return
                              }

                              const borrowData = await response.json()

                              // Update local state
                              setItems(items.map(i => i.id === newBorrow.item_id ? { ...i, quantity: i.quantity - newBorrow.quantity } : i))
                              setBorrowTransactions([...borrowTransactions, borrowData])
                              setNewBorrow({ borrower_name: '', borrower_contact: '', item_id: '', quantity: 1 })
                              setIsBorrowDialogOpen(false)
                              setError('') // Clear any previous errors
                            } catch (error) {
                              console.error('Unexpected error recording borrow:', error)
                              const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred'
                              setError(`Failed to record borrow transaction: ${errorMessage}`)
                            }
                          }}>Record Borrow</Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>

                    <Dialog open={isGiveawayDialogOpen} onOpenChange={setIsGiveawayDialogOpen}>
                      <DialogTrigger asChild>
                        <Button variant="outline">
                          <Plus className="h-4 w-4 mr-2" />
                          Item Giveaway
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Record Item Giveaway</DialogTitle>
                          <DialogDescription>Record an item given to a person</DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4">
                          {error && (
                            <Alert className="border-red-200 bg-red-50">
                              <AlertDescription className="text-red-700">
                                {error}
                              </AlertDescription>
                            </Alert>
                          )}
                          <Input
                            placeholder="Person name"
                            value={newGiveaway.person_name}
                            onChange={(e) => setNewGiveaway({ ...newGiveaway, person_name: e.target.value })}
                          />
                          <Input
                            placeholder="Contact number"
                            value={newGiveaway.contact_number}
                            onChange={(e) => setNewGiveaway({ ...newGiveaway, contact_number: e.target.value })}
                          />
                          <select 
                            className="w-full p-2 border rounded"
                            value={newGiveaway.item_id}
                            onChange={(e) => setNewGiveaway({ ...newGiveaway, item_id: e.target.value })}
                          >
                            <option value="">Select Item</option>
                            {items.map(item => (
                              <option key={item.id} value={item.id}>{item.name} (Available: {item.quantity})</option>
                            ))}
                          </select>
                          <Input
                            type="number"
                            placeholder="Quantity"
                            value={newGiveaway.quantity}
                            onChange={(e) => setNewGiveaway({ ...newGiveaway, quantity: parseInt(e.target.value) || 1 })}
                          />
                          <Input
                            type="date"
                            placeholder="Date requested"
                            value={newGiveaway.date_requested}
                            onChange={(e) => setNewGiveaway({ ...newGiveaway, date_requested: e.target.value })}
                          />
                          <Input
                            type="date"
                            placeholder="Date given"
                            value={newGiveaway.date_given}
                            onChange={(e) => setNewGiveaway({ ...newGiveaway, date_given: e.target.value })}
                          />
                        </div>
                        <DialogFooter>
                          <Button onClick={async () => {
                            try {
                              // Validate input
                              if (!newGiveaway.person_name?.trim()) {
                                setError('Person name is required')
                                return
                              }
                              if (!newGiveaway.item_id) {
                                setError('Please select an item')
                                return
                              }
                              if (!newGiveaway.quantity || newGiveaway.quantity < 1) {
                                setError('Quantity must be at least 1')
                                return
                              }

                              const selectedItem = items.find(i => i.id === newGiveaway.item_id)
                              if (!selectedItem) {
                                setError('Selected item not found')
                                return
                              }
                              if (selectedItem.quantity < newGiveaway.quantity) {
                                setError(`Insufficient stock. Available: ${selectedItem.quantity}, Requested: ${newGiveaway.quantity}`)
                                return
                              }

                              // Get authenticated user
                              const { data: userData, error: userError } = await supabase.auth.getUser()
                              if (userError || !userData.user) {
                                setError('You must be logged in to perform this action')
                                return
                              }

                              const response = await fetch('/api/item-giveaways', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({
                                  person_name: newGiveaway.person_name.trim(),
                                  contact_number: newGiveaway.contact_number?.trim() || '',
                                  item_id: newGiveaway.item_id,
                                  quantity: newGiveaway.quantity,
                                  date_requested: newGiveaway.date_requested || new Date().toISOString(),
                                  date_given: newGiveaway.date_given || new Date().toISOString(),
                                  user_id: userData.user.id
                                })
                              })

                              if (response.ok) {
                                const giveawayData = await response.json()
                                setItemGiveaways([...itemGiveaways, giveawayData])
                                
                                // Update items locally to reflect quantity change
                                setItems(items.map(item => 
                                  item.id === newGiveaway.item_id 
                                    ? { ...item, quantity: item.quantity - newGiveaway.quantity }
                                    : item
                                ))
                                
                                setNewGiveaway({ person_name: '', contact_number: '', item_id: '', quantity: 1, date_requested: '', date_given: '' })
                                setIsGiveawayDialogOpen(false)
                                setError('') // Clear any previous errors
                              } else {
                                const errorData = await response.json().catch(() => ({ error: 'Unknown server error' }))
                                const errorMessage = errorData.error || `Server error: ${response.status}`
                                setError(`Failed to record giveaway: ${errorMessage}`)
                              }
                            } catch (error) {
                              console.error('Unexpected error recording giveaway:', error)
                              const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred'
                              setError(`Failed to record giveaway: ${errorMessage}`)
                            }
                          }}>Record Giveaway</Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                  </div>
                </div>

                <Card className="border border-gray-200 bg-white shadow-lg">
                    <CardHeader>
                      <CardTitle className="text-gray-900">Active Borrowed Items</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="text-gray-900">Borrower Name</TableHead>
                            <TableHead className="text-gray-900">Contact Number</TableHead>
                            <TableHead className="text-gray-900">Item</TableHead>
                            <TableHead className="text-gray-900">Quantity</TableHead>
                            <TableHead className="text-gray-900">Borrow Date</TableHead>
                            <TableHead className="text-gray-900">Action</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {borrowTransactions.filter(t => t.status === 'borrowed').filter(transaction => {
                            const borrower = borrowers.find(b => b.id === transaction.borrower_id)
                            const item = items.find(i => i.id === transaction.item_id)
                            const matchesSearch = searchTerm === '' || 
                              (borrower?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                               borrower?.contact_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                               item?.name?.toLowerCase().includes(searchTerm.toLowerCase()))
                            const matchesItemFilter = filterItem === '' || 
                              item?.name?.toLowerCase().includes(filterItem.toLowerCase())
                            return matchesSearch && matchesItemFilter
                          }).map((transaction) => {
                            const borrower = borrowers.find(b => b.id === transaction.borrower_id)
                            const item = items.find(i => i.id === transaction.item_id)
                            return (
                              <TableRow key={transaction.id}>
                                <TableCell className="font-medium text-gray-900">
                                  {borrower?.name || 'Unknown'}
                                </TableCell>
                                <TableCell className="text-gray-700">
                                  {borrower?.contact_number || 'N/A'}
                                </TableCell>
                                <TableCell className="text-gray-700">
                                  {item?.name || 'Unknown'}
                                </TableCell>
                                <TableCell className="text-gray-700">
                                  {transaction.quantity_borrowed}
                                </TableCell>
                                <TableCell className="text-gray-700">
                                  {new Date(transaction.borrow_date).toLocaleDateString()}
                                </TableCell>
                                <TableCell>
                                  <Button 
                                    size="sm" 
                                    className="bg-green-600 hover:bg-green-700 text-white"
                                    onClick={async () => {
                                      try {
                                        // Update borrow transaction status
                                        const { error: transactionError } = await supabase
                                          .from('borrow_transactions')
                                          .update({ 
                                            status: 'returned', 
                                            return_date: new Date().toISOString(), 
                                            updated_at: new Date().toISOString() 
                                          })
                                          .eq('id', transaction.id)
                                          .single()

                                        if (transactionError) throw transactionError

                                        // Update item quantity
                                        const item = items.find(i => i.id === transaction.item_id)
                                        if (item) {
                                          const { error: itemError } = await supabase
                                            .from('items')
                                            .update({ quantity: item.quantity + transaction.quantity_borrowed })
                                            .eq('id', transaction.item_id)
                                            .single()

                                          if (itemError) throw itemError
                                        }

                                        // Update local state
                                        setBorrowTransactions(borrowTransactions.map(t => 
                                          t.id === transaction.id 
                                            ? { ...t, status: 'returned', return_date: new Date().toISOString(), updated_at: new Date().toISOString() }
                                            : t
                                        ))
                                        setItems(items.map(i => 
                                          i.id === transaction.item_id 
                                            ? { ...i, quantity: i.quantity + transaction.quantity_borrowed }
                                            : i
                                        ))
                                      } catch (error) {
                                        console.error('Error recording return:', error)
                                        setError('Failed to record return')
                                      }
                                    }}
                                  >
                                    Record Return
                                  </Button>
                                </TableCell>
                              </TableRow>
                            )
                          })}
                        </TableBody>
                      </Table>
                      {borrowTransactions.filter(t => t.status === 'borrowed').length === 0 && (
                        <div className="text-center py-8 text-gray-500">
                          No active borrowed items
                        </div>
                      )}
                    </CardContent>
                  </Card>
              </div>
            )}

            {activeTab === 'transactions' && (
              <div className="space-y-6">
                <div className="flex justify-between items-center">
                  <h2 className="text-xl font-semibold">Transaction History</h2>
                </div>

                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Type</TableHead>
                      <TableHead>Person</TableHead>
                      <TableHead>Item</TableHead>
                      <TableHead>Quantity</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {[...borrowTransactions.map(t => ({
                      type: 'Borrow',
                      person: borrowers.find(b => b.id === t.borrower_id)?.name || 'Unknown',
                      item: items.find(i => i.id === t.item_id)?.name || 'Unknown',
                      quantity: t.quantity_borrowed,
                      date: t.borrow_date,
                      status: t.status === 'borrowed' ? 'Borrowed' : `Returned (${t.return_date})`
                    })), ...itemGiveaways.map(g => ({
                      type: 'Giveaway',
                      person: g.person_name,
                      item: items.find(i => i.id === g.item_id)?.name || 'Unknown',
                      quantity: g.quantity,
                      date: g.date_given,
                      status: 'Given'
                    }))].filter(transaction => {
                      const matchesSearch = searchTerm === '' || 
                        transaction.person?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        transaction.item?.toLowerCase().includes(searchTerm.toLowerCase())
                      const matchesItemFilter = filterItem === '' || 
                        transaction.item?.toLowerCase().includes(filterItem.toLowerCase())
                      const matchesTypeFilter = filterType === 'all' || 
                        (filterType === 'borrow' && transaction.type === 'Borrow') ||
                        (filterType === 'giveaway' && transaction.type === 'Giveaway')
                      return matchesSearch && matchesItemFilter && matchesTypeFilter
                    }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map((transaction, index) => (
                      <TableRow key={index}>
                        <TableCell>
                          <span className={`px-2 py-1 rounded-full text-xs ${
                            transaction.type === 'Borrow' 
                              ? 'bg-blue-100 text-blue-800' 
                              : 'bg-orange-100 text-orange-800'
                          }`}>
                            {transaction.type}
                          </span>
                        </TableCell>
                        <TableCell className="font-medium text-black">{transaction.person}</TableCell>
                        <TableCell className="text-black">{transaction.item}</TableCell>
                        <TableCell className="text-black">{transaction.quantity}</TableCell>
                        <TableCell className="text-black">{new Date(transaction.date).toLocaleDateString()}</TableCell>
                        <TableCell className="text-black">{transaction.status}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>
        </Card>

        {/* Edit Item Dialog */}
        <Dialog open={isEditItemDialogOpen} onOpenChange={setIsEditItemDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit Item</DialogTitle>
              <DialogDescription>Update item information</DialogDescription>
            </DialogHeader>
            {editingItem && (
              <div className="space-y-4">
                <select 
                  className="w-full p-2 border rounded"
                  value={editingItem.category_id}
                  onChange={(e) => setEditingItem({ ...editingItem, category_id: e.target.value })}
                >
                  <option value="">Select Category</option>
                  {categories.map(category => (
                    <option key={category.id} value={category.id}>{category.name}</option>
                  ))}
                </select>
                <select 
                  className="w-full p-2 border rounded"
                  value={editingItem.class_id}
                  onChange={(e) => setEditingItem({ ...editingItem, class_id: e.target.value })}
                >
                  <option value="">Select Class</option>
                  {itemClasses.filter(cls => cls.category_id === editingItem.category_id).map(itemClass => (
                    <option key={itemClass.id} value={itemClass.id}>{itemClass.name}</option>
                  ))}
                </select>
                <select 
                  className="w-full p-2 border rounded"
                  value={editingItem.location_id}
                  onChange={(e) => setEditingItem({ ...editingItem, location_id: e.target.value })}
                >
                  <option value="">Select Location</option>
                  {locations.map(location => (
                    <option key={location.id} value={location.id}>{location.name}</option>
                  ))}
                </select>
                <Input
                  placeholder="Item name"
                  value={editingItem.name}
                  onChange={(e) => setEditingItem({ ...editingItem, name: e.target.value })}
                />
                <Input
                  placeholder="SN / Item Number"
                  value={editingItem.item_number}
                  onChange={(e) => setEditingItem({ ...editingItem, item_number: e.target.value })}
                />
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Quantity</label>
                  <Input
                    type="number"
                    value={editingItem.quantity}
                    onChange={(e) => setEditingItem({ ...editingItem, quantity: parseInt(e.target.value) || 0 })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Minimum Stock</label>
                  <Input
                    type="number"
                    value={editingItem.minimum_stock}
                    onChange={(e) => setEditingItem({ ...editingItem, minimum_stock: parseInt(e.target.value) || 0 })}
                  />
                </div>
                <Input
                  placeholder="Unit (e.g., pcs, kg, liters)"
                  value={editingItem.unit}
                  onChange={(e) => setEditingItem({ ...editingItem, unit: e.target.value })}
                />
                <Input
                  placeholder="Description"
                  value={editingItem.description}
                  onChange={(e) => setEditingItem({ ...editingItem, description: e.target.value })}
                />
              </div>
            )}
            <DialogFooter>
              <Button onClick={async () => {
                if (editingItem && editingItem.category_id && editingItem.class_id && editingItem.location_id && editingItem.name) {
                  try {
                    const response = await fetch('/api/items', {
                      method: 'PUT',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify(editingItem)
                    })

                    if (response.ok) {
                      const updatedItem = await response.json()
                      setItems(items.map(i => i.id === editingItem.id ? updatedItem : i))
                      setIsEditItemDialogOpen(false)
                      setEditingItem(null)
                    } else {
                      const error = await response.json()
                      setError(error.error || 'Failed to update item')
                    }
                  } catch (error) {
                    setError('Failed to update item')
                  }
                } else {
                  setError('Please fill in all required fields')
                }
              }}>Save Changes</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        </main>

      </div>
    </div>
  )
}
