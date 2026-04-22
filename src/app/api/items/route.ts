import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase'

export async function GET(request: NextRequest) {
  try {
    const supabase = createAdminClient()
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('user_id')

    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 400 }
      )
    }

    const { data, error } = await supabase
      .from('items')
      .select(`
        *,
        categories:category_id (name),
        item_classes:class_id (name),
        locations:location_id (name)
      `)
      .eq('user_id', userId)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Error fetching items:', error)
      return NextResponse.json(
        { error: 'Failed to fetch items' },
        { status: 500 }
      )
    }

    return NextResponse.json(data)
  } catch (error) {
    console.error('Unexpected error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { 
      name, 
      description, 
      quantity, 
      minimum_stock, 
      unit, 
      item_number, 
      category_id, 
      class_id, 
      location_id, 
      user_id 
    } = body

    if (!name || !category_id || !class_id || !location_id || !user_id) {
      return NextResponse.json(
        { error: 'Name, category, class, location, and user ID are required' },
        { status: 400 }
      )
    }

    const supabase = createAdminClient()
    const { data, error } = await supabase
      .from('items')
      .insert([{
        name,
        description,
        quantity: quantity || 0,
        minimum_stock: minimum_stock || 0,
        unit,
        item_number,
        category_id,
        class_id,
        location_id,
        user_id
      }])
      .select(`
        *,
        categories:category_id (name),
        item_classes:class_id (name),
        locations:location_id (name)
      `)
      .single()

    if (error) {
      console.error('Error creating item:', error)
      return NextResponse.json(
        { error: 'Failed to create item' },
        { status: 500 }
      )
    }

    return NextResponse.json(data, { status: 201 })
  } catch (error) {
    console.error('Unexpected error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { 
      id, 
      name, 
      description, 
      quantity, 
      minimum_stock, 
      unit, 
      item_number, 
      category_id, 
      class_id, 
      location_id 
    } = body

    if (!id) {
      return NextResponse.json(
        { error: 'Item ID is required' },
        { status: 400 }
      )
    }

    const supabase = createAdminClient()
    const updateData: Record<string, unknown> = { updated_at: new Date().toISOString() }
    
    if (name) updateData.name = name
    if (description !== undefined) updateData.description = description
    if (quantity !== undefined) updateData.quantity = quantity
    if (minimum_stock !== undefined) updateData.minimum_stock = minimum_stock
    if (unit !== undefined) updateData.unit = unit
    if (item_number !== undefined) updateData.item_number = item_number
    if (category_id) updateData.category_id = category_id
    if (class_id) updateData.class_id = class_id
    if (location_id) updateData.location_id = location_id

    const { data, error } = await supabase
      .from('items')
      .update(updateData)
      .eq('id', id)
      .select(`
        *,
        categories:category_id (name),
        item_classes:class_id (name),
        locations:location_id (name)
      `)
      .single()

    if (error) {
      console.error('Error updating item:', error)
      return NextResponse.json(
        { error: 'Failed to update item' },
        { status: 500 }
      )
    }

    return NextResponse.json(data)
  } catch (error) {
    console.error('Unexpected error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json(
        { error: 'Item ID is required' },
        { status: 400 }
      )
    }

    const supabase = createAdminClient()
    const { error } = await supabase
      .from('items')
      .delete()
      .eq('id', id)

    if (error) {
      console.error('Error deleting item:', error)
      return NextResponse.json(
        { error: 'Failed to delete item' },
        { status: 500 }
      )
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Unexpected error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
