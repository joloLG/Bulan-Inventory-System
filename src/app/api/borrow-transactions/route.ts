import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { 
      borrower_name, 
      borrower_contact, 
      item_id, 
      quantity, 
      user_id 
    } = body

    if (!borrower_name || !item_id || !user_id) {
      return NextResponse.json(
        { error: 'Borrower name, item ID, and user ID are required' },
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

    // Check if borrower exists, if not, create one
    let borrower
    const { data: existingBorrower } = await supabase
      .from('borrowers')
      .select('*')
      .eq('name', borrower_name)
      .eq('user_id', user_id)
      .single()

    if (existingBorrower) {
      borrower = existingBorrower
    } else {
      const { data: newBorrower, error: borrowerError } = await supabase
        .from('borrowers')
        .insert([{
          name: borrower_name,
          contact_number: borrower_contact || '',
          user_id: user_id
        }])
        .select()
        .single()

      if (borrowerError) {
        console.error('Error creating borrower:', borrowerError)
        return NextResponse.json(
          { error: 'Failed to create borrower' },
          { status: 500 }
        )
      }
      borrower = newBorrower
    }

    // Create borrow transaction
    const { data: borrowData, error: borrowError } = await supabase
      .from('borrow_transactions')
      .insert([{
        user_id: user_id,
        borrower_id: borrower.id,
        item_id: item_id,
        quantity_borrowed: quantity || 1,
        borrow_date: new Date().toISOString(),
        status: 'borrowed'
      }])
      .select(`
        *,
        borrowers:borrower_id (name, contact_number),
        items:item_id (name)
      `)
      .single()

    if (borrowError) {
      console.error('Error creating borrow transaction:', borrowError)
      return NextResponse.json(
        { error: 'Failed to create borrow transaction' },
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

    return NextResponse.json(borrowData, { status: 201 })
  } catch (error) {
    console.error('Unexpected error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
