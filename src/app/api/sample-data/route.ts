import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { insertSampleData } from '@/lib/sampleData'

export async function POST(request: NextRequest) {
  try {
    if (!supabase) {
      return NextResponse.json({ error: 'Supabase not configured' }, { status: 500 })
    }

    const { userId } = await request.json()

    if (!userId) {
      return NextResponse.json({ error: 'User ID required' }, { status: 400 })
    }

    // Check if user already has data
    const { data: existingData, error: checkError } = await supabase
      .from('symptoms')
      .select('id')
      .eq('user_id', userId)
      .limit(1)

    if (checkError) {
      return NextResponse.json({ error: 'Failed to check existing data' }, { status: 500 })
    }

    if (existingData && existingData.length > 0) {
      return NextResponse.json({ 
        error: 'User already has symptom data. Sample data can only be inserted for new accounts.' 
      }, { status: 400 })
    }

    // Insert sample data
    const result = await insertSampleData(userId, supabase)

    return NextResponse.json({ 
      success: true,
      message: `Successfully inserted ${result.successful} sample symptoms.`,
      ...result
    })

  } catch (error) {
    console.error('Sample data insertion error:', error)
    return NextResponse.json({ error: 'Failed to insert sample data' }, { status: 500 })
  }
}