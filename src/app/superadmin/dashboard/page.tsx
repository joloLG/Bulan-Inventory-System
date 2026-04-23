'use client'

import { useState, useEffect } from 'react'
import Image from 'next/image'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Plus, Users, Building, Shield, Ban, CheckCircle, Edit, Trash2, Search, Filter, Download, LogOut, Bell, Settings, Menu, X, TrendingUp } from 'lucide-react'
import { Department, AuthUser } from '@/types/auth'
import { useAuth } from '@/hooks/useAuth'

export default function SuperAdminDashboard() {
  const { user: authUser, loading: authLoading, error: authError, signOut } = useAuth('superadmin')
  
  const [activeTab, setActiveTab] = useState('departments')
  const [isLoading, setIsLoading] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [error, setError] = useState('')
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  
  const [departments, setDepartments] = useState<Department[]>([])
  const [users, setUsers] = useState<AuthUser[]>([])
  const [dataLoading, setDataLoading] = useState(true)

  const [isDepartmentDialogOpen, setIsDepartmentDialogOpen] = useState(false)
  const [isUserEditDialogOpen, setIsUserEditDialogOpen] = useState(false)
  const [isDepartmentEditDialogOpen, setIsDepartmentEditDialogOpen] = useState(false)
  
  const [newDepartment, setNewDepartment] = useState({ name: '', description: '' })
  const [editingUser, setEditingUser] = useState<AuthUser | null>(null)
  const [editingDepartment, setEditingDepartment] = useState<Department | null>(null)

  // Fetch data from API
  const fetchData = async () => {
    try {
      setDataLoading(true)
      const [departmentsRes, usersRes] = await Promise.all([
        fetch('/api/departments'),
        fetch('/api/users')
      ])

      if (departmentsRes.ok) {
        const departmentsData = await departmentsRes.json()
        setDepartments(departmentsData || [])
      }

      if (usersRes.ok) {
        const usersData = await usersRes.json()
        // Transform user data to match AuthUser interface
        const transformedUsers = usersData.map((user: any) => ({
          ...user,
          department_id: user.department_id || ''
        }))
        setUsers(transformedUsers || [])
      }
    } catch (error) {
      console.error('Error fetching data:', error)
      setError('Failed to load data')
    } finally {
      setDataLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  // Filter data based on search term
  const filteredDepartments = departments.filter(dept => 
    dept.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    dept.description?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const filteredUsers = users.filter(user => 
    user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.contact_number.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const stats = {
    totalDepartments: departments.length,
    totalUsers: users.length,
    activeUsers: users.filter(u => u.status === 'active').length,
    suspendedUsers: users.filter(u => u.status === 'suspended').length,
    bannedUsers: users.filter(u => u.status === 'banned').length
  }

  const handleAddDepartment = async () => {
    if (newDepartment.name) {
      try {
        const response = await fetch('/api/departments', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newDepartment)
        })

        if (response.ok) {
          const newDept = await response.json()
          setDepartments([...departments, newDept])
          setNewDepartment({ name: '', description: '' })
          setIsDepartmentDialogOpen(false)
        } else {
          const error = await response.json()
          setError(error.error || 'Failed to create department')
        }
      } catch (error) {
        setError('Failed to create department')
      }
    }
  }

  const handleEditUser = (user: AuthUser) => {
    setEditingUser(user)
    setIsUserEditDialogOpen(true)
  }

  const handleSaveUser = async () => {
    if (editingUser) {
      try {
        const response = await fetch('/api/users', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(editingUser)
        })

        if (response.ok) {
          const updatedUser = await response.json()
          setUsers(users.map(u => u.id === editingUser.id ? updatedUser : u))
          setIsUserEditDialogOpen(false)
          setEditingUser(null)
        } else {
          const error = await response.json()
          setError(error.error || 'Failed to update user')
        }
      } catch (error) {
        setError('Failed to update user')
      }
    }
  }

  const handleEditDepartment = (department: Department) => {
    setEditingDepartment(department)
    setIsDepartmentEditDialogOpen(true)
  }

  const handleSaveDepartment = async () => {
    if (editingDepartment) {
      try {
        const response = await fetch('/api/departments', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(editingDepartment)
        })

        if (response.ok) {
          const updatedDept = await response.json()
          setDepartments(departments.map(d => d.id === editingDepartment.id ? updatedDept : d))
          setIsDepartmentEditDialogOpen(false)
          setEditingDepartment(null)
        } else {
          const error = await response.json()
          setError(error.error || 'Failed to update department')
        }
      } catch (error) {
        setError('Failed to update department')
      }
    }
  }

  const handleUserStatusChange = async (userId: string, newStatus: 'active' | 'suspended' | 'banned') => {
    try {
      const response = await fetch('/api/users', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: userId, status: newStatus })
      })

      if (response.ok) {
        const updatedUser = await response.json()
        setUsers(users.map(u => u.id === userId ? updatedUser : u))
      } else {
        const error = await response.json()
        setError(error.error || 'Failed to update user status')
      }
    } catch (error) {
      setError('Failed to update user status')
    }
  }

  const handleDeleteDepartment = async (departmentId: string) => {
    if (confirm('Are you sure you want to delete this department?')) {
      try {
        const response = await fetch(`/api/departments?id=${departmentId}`, {
          method: 'DELETE'
        })

        if (response.ok) {
          setDepartments(departments.filter(d => d.id !== departmentId))
        } else {
          const error = await response.json()
          setError(error.error || 'Failed to delete department')
        }
      } catch (error) {
        setError('Failed to delete department')
      }
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50">
      {/* Header */}
      <header className="bg-gradient-to-r from-blue-600 via-blue-500 to-indigo-600 border-b border-gray-200 shadow-lg">
        <div className="px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center">
              <Button
                variant="ghost"
                size="sm"
                className="lg:hidden text-white hover:bg-white/10 transition-all duration-200"
                onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              >
                <Menu className="h-5 w-5" />
              </Button>
              <div className="flex items-center ml-4 lg:ml-0">
                <div className="relative">
                  <div className="absolute inset-0 bg-white/20 rounded-full blur-md"></div>
                  <Image src="/image/bulan-logo.png" alt="Bulan Logo" width={32} height={32} className="relative z-10 mr-3" />
                </div>
                <h1 className="text-xl font-bold text-white drop-shadow-lg">Bulan Inventory</h1>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <Button variant="ghost" size="sm" className="text-white hover:bg-white/10 transition-all duration-200 rounded-full">
                <Bell className="h-5 w-5" />
              </Button>
              <Button variant="ghost" size="sm" className="text-white hover:bg-white/10 transition-all duration-200 rounded-full">
                <Settings className="h-5 w-5" />
              </Button>
              <Button variant="ghost" size="sm" className="text-white hover:bg-white/10 transition-all duration-200 rounded-full" onClick={signOut}>
                <LogOut className="h-5 w-5" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Sidebar */}
        <aside className={`${isSidebarOpen ? 'block' : 'hidden'} lg:block w-64 bg-gradient-to-b from-blue-100 via-blue-50 to-indigo-50 border-r border-gray-200 min-h-screen flex flex-col shadow-xl`}>
          <nav className="p-4 space-y-2 flex-1">
            {[
              { id: 'departments', label: 'Departments', icon: Building },
              { id: 'users', label: 'Users', icon: Users },
              { id: 'analytics', label: 'Analytics', icon: TrendingUp },
              { id: 'settings', label: 'Settings', icon: Settings },
            ].map((item) => (
              <Button
                key={item.id}
                variant={activeTab === item.id ? 'default' : 'ghost'}
                className={`w-full justify-start transition-all duration-300 transform hover:scale-105 ${
                  activeTab === item.id 
                    ? 'bg-gradient-to-r from-blue-500 to-indigo-500 text-white shadow-lg border-0' 
                    : 'text-gray-700 hover:bg-gradient-to-r hover:from-blue-100 hover:to-indigo-100 hover:text-gray-900'
                }`}
                onClick={() => setActiveTab(item.id)}
              >
                <item.icon className="h-4 w-4 mr-3" />
                {item.label}
              </Button>
            ))}
          </nav>
          
          {/* Footer */}
          <div className="p-4 border-t border-gray-200 bg-gradient-to-r from-blue-100 to-indigo-100">
            <div className="text-xs text-gray-700 space-y-1">
              <p className="font-semibold text-gray-800">Developed by JOHN LLOYD L. GRACILLA @ 2026</p>
              <p className="text-gray-600">Bulan Inventory Management System</p>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-6 overflow-auto bg-gradient-to-br from-white via-blue-50/30 to-indigo-50/30">

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
          <Card className="border-0 bg-gradient-to-br from-blue-500 to-blue-600 shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-white">Departments</CardTitle>
              <div className="bg-white/20 p-2 rounded-full">
                <Building className="h-4 w-4 text-white" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">{stats.totalDepartments}</div>
            </CardContent>
          </Card>
          <Card className="border-0 bg-gradient-to-br from-indigo-500 to-indigo-600 shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-white">Total Users</CardTitle>
              <div className="bg-white/20 p-2 rounded-full">
                <Users className="h-4 w-4 text-white" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">{stats.totalUsers}</div>
            </CardContent>
          </Card>
          <Card className="border-0 bg-gradient-to-br from-green-500 to-emerald-600 shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-white">Active Users</CardTitle>
              <div className="bg-white/20 p-2 rounded-full">
                <CheckCircle className="h-4 w-4 text-white" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">{stats.activeUsers}</div>
            </CardContent>
          </Card>
          <Card className="border-0 bg-gradient-to-br from-amber-500 to-orange-600 shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-white">Suspended</CardTitle>
              <div className="bg-white/20 p-2 rounded-full">
                <Ban className="h-4 w-4 text-white" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">{stats.suspendedUsers}</div>
            </CardContent>
          </Card>
          <Card className="border-0 bg-gradient-to-br from-red-500 to-pink-600 shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-white">Banned</CardTitle>
              <div className="bg-white/20 p-2 rounded-full">
                <Shield className="h-4 w-4 text-white" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">{stats.bannedUsers}</div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <Card className="border-0 bg-white/80 backdrop-blur-sm shadow-2xl">
          {/* Search Bar */}
          <div className="p-4 border-b border-gray-200 bg-gradient-to-r from-gray-50 to-blue-50">
            <div className="flex items-center space-x-4">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  type="text"
                  placeholder={`Search ${activeTab}...`}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 border border-gray-300 bg-white/90 backdrop-blur-sm text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                />
              </div>
              <Button variant="outline" className="flex items-center space-x-2 border border-gray-300 text-gray-700 hover:bg-gradient-to-r hover:from-blue-500 hover:to-indigo-500 hover:text-white hover:border-transparent transition-all duration-300">
                <Filter className="h-4 w-4" />
                <span>Filter</span>
              </Button>
              <Button variant="outline" className="flex items-center space-x-2 border border-gray-300 text-gray-700 hover:bg-gradient-to-r hover:from-green-500 hover:to-emerald-500 hover:text-white hover:border-transparent transition-all duration-300">
                <Download className="h-4 w-4" />
                <span>Export</span>
              </Button>
            </div>
          </div>

          <div className="p-6">
            {dataLoading ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                <span className="ml-2 text-black">Loading data...</span>
              </div>
            ) : activeTab === 'departments' && (
              <div className="space-y-6">
                <div className="flex justify-between items-center">
                  <h2 className="text-xl font-semibold text-gray-800">Department Management</h2>
                  <Dialog open={isDepartmentDialogOpen} onOpenChange={setIsDepartmentDialogOpen}>
                    <DialogTrigger asChild>
                      <Button className="bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white shadow-lg transition-all duration-300 transform hover:scale-105">
                        <Plus className="h-4 w-4 mr-2" />
                        Add Department
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-gray-200 shadow-2xl">
                      <div className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 40 }}></div>
                      <div className="relative z-50">
                      <DialogHeader>
                        <DialogTitle className="text-gray-800">Add New Department</DialogTitle>
                        <DialogDescription className="text-gray-600">Create a new department in the system</DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div>
                          <Label htmlFor="dept-name" className="text-gray-700">Department Name</Label>
                          <Input
                            id="dept-name"
                            value={newDepartment.name}
                            onChange={(e) => setNewDepartment({ ...newDepartment, name: e.target.value })}
                            placeholder="Enter department name"
                            className="border border-gray-300 bg-white text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                          />
                        </div>
                        <div>
                          <Label htmlFor="dept-description" className="text-gray-700">Description</Label>
                          <Input
                            id="dept-description"
                            value={newDepartment.description}
                            onChange={(e) => setNewDepartment({ ...newDepartment, description: e.target.value })}
                            placeholder="Enter department description"
                            className="border border-gray-300 bg-white text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                          />
                        </div>
                      </div>
                      <DialogFooter>
                        <Button onClick={handleAddDepartment} className="bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white shadow-lg transition-all duration-300">Save Department</Button>
                      </DialogFooter>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>

                <Table>
                  <TableHeader>
                    <TableRow className="bg-gradient-to-r from-gray-50 to-blue-50">
                      <TableHead className="text-gray-800 font-semibold">Department Name</TableHead>
                      <TableHead className="text-gray-800 font-semibold">Description</TableHead>
                      <TableHead className="text-gray-800 font-semibold">Created Date</TableHead>
                      <TableHead className="text-gray-800 font-semibold">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredDepartments.map((department, index) => (
                      <TableRow key={department.id} className={`hover:bg-gradient-to-r hover:from-blue-50 hover:to-indigo-50 transition-all duration-200 ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}`}>
                        <TableCell className="font-medium text-gray-800">{department.name}</TableCell>
                        <TableCell className="text-gray-600">{department.description}</TableCell>
                        <TableCell className="text-gray-600">{new Date(department.created_at).toLocaleDateString()}</TableCell>
                        <TableCell>
                          <div className="flex space-x-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleEditDepartment(department)}
                              className="border border-gray-300 text-gray-700 hover:bg-gradient-to-r hover:from-blue-500 hover:to-indigo-500 hover:text-white hover:border-transparent transition-all duration-300"
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleDeleteDepartment(department.id)}
                              className="border border-gray-300 text-gray-700 hover:bg-gradient-to-r hover:from-red-500 hover:to-pink-500 hover:text-white hover:border-transparent transition-all duration-300"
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

            {activeTab === 'users' && (
              <div className="space-y-6">
                <div className="flex justify-between items-center">
                  <h2 className="text-xl font-semibold text-gray-800">User Management</h2>
                </div>

                <Table>
                  <TableHeader>
                    <TableRow className="bg-gradient-to-r from-gray-50 to-blue-50">
                      <TableHead className="text-gray-800 font-semibold">Name</TableHead>
                      <TableHead className="text-gray-800 font-semibold">Email</TableHead>
                      <TableHead className="text-gray-800 font-semibold">Contact</TableHead>
                      <TableHead className="text-gray-800 font-semibold">Department</TableHead>
                      <TableHead className="text-gray-800 font-semibold">Role</TableHead>
                      <TableHead className="text-gray-800 font-semibold">Status</TableHead>
                      <TableHead className="text-gray-800 font-semibold">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredUsers.map((user, index) => (
                      <TableRow key={user.id} className={`hover:bg-gradient-to-r hover:from-blue-50 hover:to-indigo-50 transition-all duration-200 ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}`}>
                        <TableCell className="font-medium text-gray-800">{user.name}</TableCell>
                        <TableCell className="text-gray-600">{user.email}</TableCell>
                        <TableCell className="text-gray-600">{user.contact_number}</TableCell>
                        <TableCell className="text-gray-600">{departments.find(d => d.id === user.department_id)?.name || 'Unknown'}</TableCell>
                        <TableCell>
                          <span className={`px-2 py-1 rounded-full text-xs ${
                            user.role === 'superadmin' ? 'bg-purple-100 text-purple-800' :
                            user.role === 'admin' ? 'bg-blue-100 text-blue-800' :
                            'bg-gray-100 text-gray-800'
                          }`}>
                            {user.role}
                          </span>
                        </TableCell>
                        <TableCell>
                          <span className={`px-2 py-1 rounded-full text-xs ${
                            user.status === 'active' ? 'bg-green-100 text-green-800' :
                            user.status === 'suspended' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-red-100 text-red-800'
                          }`}>
                            {user.status}
                          </span>
                        </TableCell>
                        <TableCell>
                          <div className="flex space-x-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleEditUser(user)}
                              className="border border-gray-300 text-gray-700 hover:bg-gradient-to-r hover:from-blue-500 hover:to-indigo-500 hover:text-white hover:border-transparent transition-all duration-300"
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            {user.status === 'active' && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleUserStatusChange(user.id, 'suspended')}
                                className="border border-gray-300 text-gray-700 hover:bg-gradient-to-r hover:from-amber-500 hover:to-orange-500 hover:text-white hover:border-transparent transition-all duration-300"
                              >
                                <Ban className="h-4 w-4" />
                              </Button>
                            )}
                            {(user.status === 'suspended' || user.status === 'banned') && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleUserStatusChange(user.id, 'active')}
                                className="border border-gray-300 text-gray-700 hover:bg-gradient-to-r hover:from-green-500 hover:to-emerald-500 hover:text-white hover:border-transparent transition-all duration-300"
                              >
                                <CheckCircle className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>
        </Card>
        </main>
      </div>

      {/* Edit User Dialog */}
      <Dialog open={isUserEditDialogOpen} onOpenChange={setIsUserEditDialogOpen}>
        <DialogContent className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-gray-200 shadow-2xl">
          <div className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 40 }}></div>
          <div className="relative z-50">
          <DialogHeader>
            <DialogTitle className="text-gray-800">Edit User</DialogTitle>
            <DialogDescription className="text-gray-600">Update user information and permissions</DialogDescription>
          </DialogHeader>
          {editingUser && (
            <div className="space-y-4">
              <div>
                <Label htmlFor="edit-name" className="text-gray-700">Full Name</Label>
                <Input
                  id="edit-name"
                  value={editingUser.name}
                  onChange={(e) => setEditingUser({ ...editingUser, name: e.target.value })}
                  className="border border-gray-300 bg-white text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                />
              </div>
              <div>
                <Label htmlFor="edit-email" className="text-gray-700">Email</Label>
                <Input
                  id="edit-email"
                  type="email"
                  value={editingUser.email}
                  onChange={(e) => setEditingUser({ ...editingUser, email: e.target.value })}
                  className="border border-gray-300 bg-white text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                />
              </div>
              <div>
                <Label htmlFor="edit-contact" className="text-gray-700">Contact Number</Label>
                <Input
                  id="edit-contact"
                  value={editingUser.contact_number}
                  onChange={(e) => setEditingUser({ ...editingUser, contact_number: e.target.value })}
                  className="border border-gray-300 bg-white text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                />
              </div>
              <div>
                <Label htmlFor="edit-department" className="text-gray-700">Department</Label>
                <select
                  id="edit-department"
                  className="w-full p-2 border border-gray-300 bg-white text-gray-900 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                  value={editingUser.department_id}
                  onChange={(e) => setEditingUser({ ...editingUser, department_id: e.target.value })}
                >
                  {departments.map(dept => (
                    <option key={dept.id} value={dept.id}>{dept.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor="edit-role" className="text-gray-700">Role</Label>
                <select
                  id="edit-role"
                  className="w-full p-2 border border-gray-300 bg-white text-gray-900 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                  value={editingUser.role}
                  onChange={(e) => setEditingUser({ ...editingUser, role: e.target.value as 'user' | 'admin' | 'superadmin' })}
                >
                  <option value="user">User</option>
                  <option value="admin">Admin</option>
                  <option value="superadmin">Super Admin</option>
                </select>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button onClick={handleSaveUser} className="bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white shadow-lg transition-all duration-300">Save Changes</Button>
          </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Department Dialog */}
      <Dialog open={isDepartmentEditDialogOpen} onOpenChange={setIsDepartmentEditDialogOpen}>
        <DialogContent className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-gray-200 shadow-2xl">
          <div className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 40 }}></div>
          <div className="relative z-50">
          <DialogHeader>
            <DialogTitle className="text-gray-800">Edit Department</DialogTitle>
            <DialogDescription className="text-gray-600">Update department information</DialogDescription>
          </DialogHeader>
          {editingDepartment && (
            <div className="space-y-4">
              <div>
                <Label htmlFor="edit-dept-name" className="text-gray-700">Department Name</Label>
                <Input
                  id="edit-dept-name"
                  value={editingDepartment.name}
                  onChange={(e) => setEditingDepartment({ ...editingDepartment, name: e.target.value })}
                  className="border border-gray-300 bg-white text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                />
              </div>
              <div>
                <Label htmlFor="edit-dept-description" className="text-gray-700">Description</Label>
                <Input
                  id="edit-dept-description"
                  value={editingDepartment.description}
                  onChange={(e) => setEditingDepartment({ ...editingDepartment, description: e.target.value })}
                  className="border border-gray-300 bg-white text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button onClick={handleSaveDepartment} className="bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white shadow-lg transition-all duration-300">Save Changes</Button>
          </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
