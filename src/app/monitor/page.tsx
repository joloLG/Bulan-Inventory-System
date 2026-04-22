'use client'

import { useState, useEffect, useCallback } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { supabase } from '@/lib/supabase'

export default function MonitorPage() {
  const [authUsers, setAuthUsers] = useState<any[]>([])
  const [dbUsers, setDbUsers] = useState<any[]>([])

  const fetchData = useCallback(async () => {
    try {
      // Get auth users (admin only)
      const { data: authData } = await supabase.auth.admin.listUsers()
      setAuthUsers(authData?.users || [])

      // Get database users
      const { data: dbData } = await supabase
        .from('users')
        .select('*')
        .order('created_at', { ascending: false })
      setDbUsers(dbData || [])
    } catch (error) {
      console.error('Monitor error:', error)
    }
  }, [])

  useEffect(() => {
    fetchData()
    const interval = setInterval(fetchData, 5000) // Refresh every 5 seconds
    return () => clearInterval(interval)
  }, [fetchData])

  const compareUsers = () => {
    const authUserIds = new Set(authUsers.map(u => u.id))
    const dbUserIds = new Set(dbUsers.map(u => u.id))
    
    const missingInDb = authUsers.filter(u => !dbUserIds.has(u.id))
    const extraInDb = dbUsers.filter(u => !authUserIds.has(u.id))
    
    return { missingInDb, extraInDb }
  }

  const { missingInDb, extraInDb } = compareUsers()

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-600 via-pink-600 to-indigo-600 p-6">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold text-white mb-8">Registration Monitor</h1>
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <Card className="border-0 bg-white/95 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-lg">Auth Users</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-purple-600">{authUsers.length}</div>
              <p className="text-sm text-gray-600">Users in Supabase Auth</p>
            </CardContent>
          </Card>
          
          <Card className="border-0 bg-white/95 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-lg">Database Users</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-600">{dbUsers.length}</div>
              <p className="text-sm text-gray-600">Users in database table</p>
            </CardContent>
          </Card>
          
          <Card className="border-0 bg-white/95 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-lg">Missing Profiles</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-red-600">{missingInDb.length}</div>
              <p className="text-sm text-gray-600">Auth users without profiles</p>
            </CardContent>
          </Card>
        </div>

        {missingInDb.length > 0 && (
          <Card className="border-0 bg-white/95 backdrop-blur-sm mb-6">
            <CardHeader>
              <CardTitle className="text-lg text-red-600">Users Missing Database Profiles</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {missingInDb.map(user => (
                  <div key={user.id} className="flex items-center justify-between p-3 bg-red-50 rounded-lg">
                    <div>
                      <p className="font-medium">{user.email}</p>
                      <p className="text-sm text-gray-600">
                        Created: {new Date(user.created_at).toLocaleString()}
                      </p>
                      <p className="text-sm text-gray-600">
                        Confirmed: {user.email_confirmed_at ? 'Yes' : 'No'}
                      </p>
                    </div>
                    <div className="px-2 py-1 bg-red-500 text-white text-xs rounded-full">Missing Profile</div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="border-0 bg-white/95 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-lg">Recent Auth Users</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {authUsers.slice(0, 10).map(user => (
                  <div key={user.id} className="p-3 bg-gray-50 rounded-lg">
                    <p className="font-medium">{user.email}</p>
                    <p className="text-sm text-gray-600">
                      Created: {new Date(user.created_at).toLocaleString()}
                    </p>
                    <p className="text-sm text-gray-600">
                      Confirmed: {user.email_confirmed_at ? 'Yes' : 'No'}
                    </p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 bg-white/95 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-lg">Recent Database Users</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {dbUsers.slice(0, 10).map(user => (
                  <div key={user.id} className="p-3 bg-gray-50 rounded-lg">
                    <p className="font-medium">{user.name} ({user.email})</p>
                    <p className="text-sm text-gray-600">
                      Role: {user.role} | Department: {user.department_id || 'None'}
                    </p>
                    <p className="text-sm text-gray-600">
                      Created: {new Date(user.created_at).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="mt-6 flex justify-center">
          <Button onClick={fetchData} className="bg-purple-600 hover:bg-purple-700">
            Refresh Data
          </Button>
        </div>
      </div>
    </div>
  )
}
