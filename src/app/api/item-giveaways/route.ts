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
      .from('item_giveaways')
      .select(`
        *,
        items:item_id (name)
      `)
      .eq('user_id', userId)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Error fetching item giveaways:', error)
      return NextResponse.json(
        { error: 'Failed to fetch item giveaways' },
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
      person_name, 
      contact_number, 
      item_id, 
      quantity, 
      date_requested, 
      date_given, 
      user_id 
    } = body

    if (!person_name || !item_id || !user_id) {
      return NextResponse.json(
        { error: 'Person name, item ID, and user ID are required' },
        { status: 400 }
      )
    }

    const supabase = createAdminClient()

    // Check if item has sufficient quantity
    const { data: item, error: itemError } = await supabase
      .from('items')
      .select('quantity')
      .eq('id', item_id)
      .single()

    if (itemError || !item) {
      return NextResponse.json(
        { error: 'Item not found' },
        { status: 404 }
      )
    }

    if (item.quantity < quantity) {
      return NextResponse.json(
        { error: 'Insufficient stock available' },
        { status: 400 }
      )
    }

    // Create giveaway record
    const { data: giveawayData, error: giveawayError } = await supabase
      .from('item_giveaways')
      .insert([{
        person_name,
        contact_number,
        item_id,
        quantity: quantity || 1,
        date_requested: date_requested || new Date().toISOString(),
        date_given: date_given || new Date().toISOString(),
        user_id
      }])
      .select(`
        *,
        items:item_id (name)
      `)
      .single()

    if (giveawayError) {
      console.error('Error creating giveaway:', giveawayError)
      return NextResponse.json(
        { error: 'Failed to create giveaway record' },
        { status: 500 }
      )
    }

    // Update item quantity
    const { error: updateError } = await supabase
      .from('items')
      .update({ 
        quantity: item.quantity - quantity,
        updated_at: new Date().toISOString()
      })
      .eq('id', item_id)

    if (updateError) {
      console.error('Error updating item quantity:', updateError)
      return NextResponse.json(
        { error: 'Failed to update item quantity' },
        { status: 500 }
      )
    }

    return NextResponse.json(giveawayData, { status: 201 })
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
      person_name, 
      contact_number, 
      item_id, 
      quantity, 
      date_requested, 
      date_given 
    } = body

    if (!id) {
      return NextResponse.json(
        { error: 'Giveaway ID is required' },
        { status: 400 }
      )
    }

    const supabase = createAdminClient()
    const updateData: Record<string, unknown> = { updated_at: new Date().toISOString() }
    
    if (person_name) updateData.person_name = person_name
    if (contact_number !== undefined) updateData.contact_number = contact_number
    if (item_id) updateData.item_id = item_id
    if (quantity !== undefined) updateData.quantity = quantity
    if (date_requested) updateData.date_requested = date_requested
    if (date_given) updateData.date_given = date_given

    const { data, error } = await supabase
      .from('item_giveaways')
      .update(updateData)
      .eq('id', id)
      .select(`
        *,
        items:item_id (name)
      `)
      .single()

    if (error) {
      console.error('Error updating giveaway:', error)
      return NextResponse.json(
        { error: 'Failed to update giveaway' },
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
        { error: 'Giveaway ID is required' },
        { status: 400 }
      )
    }

    const supabase = createAdminClient()
    const { error } = await supabase
      .from('item_giveaways')
      .delete()
      .eq('id', id)

    if (error) {
      console.error('Error deleting giveaway:', error)
      return NextResponse.json(
        { error: 'Failed to delete giveaway' },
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
