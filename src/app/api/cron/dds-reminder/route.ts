import { NextResponse } from 'next/server'
import { isValidCronRequest } from '@/lib/apiAuth'

// Vercel Cron: runs daily at 5:00 AM UTC (10:30 AM IST)
// Calls the Supabase Edge Function that sends DDS deadline reminders
export const dynamic = 'force-dynamic'
export const maxDuration = 60

export async function GET(request: Request) {
  if (!isValidCronRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    if (!supabaseUrl) {
      throw new Error('NEXT_PUBLIC_SUPABASE_URL not configured')
    }

    const response = await fetch(
      `${supabaseUrl}/functions/v1/dds-deadline-reminder`,
      {
        method: 'GET',
        headers: {
          'x-cron-secret': process.env.CRON_SECRET ?? '',
          'Content-Type': 'application/json',
        },
      }
    )

    if (!response.ok) {
      const error = await response.text()
      console.error('[cron/dds-reminder] Edge function error:', error)
      return NextResponse.json({ success: false, error }, { status: 500 })
    }

    const result = await response.json()
    console.log('[cron/dds-reminder] Completed:', result)
    return NextResponse.json({ success: true, result })
  } catch (err) {
    console.error('[cron/dds-reminder] Fatal error:', err)
    return NextResponse.json(
      { success: false, error: String(err) },
      { status: 500 }
    )
  }
}
