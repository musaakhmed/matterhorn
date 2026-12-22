import { NextResponse } from 'next/server';
import { fetchMatterhornVisibility } from '@/lib/weather';

export const revalidate = 1800; // 30-minute ISR / cache revalidation

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept',
};

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: CORS_HEADERS,
  });
}

export async function GET() {
  try {
    const data = await fetchMatterhornVisibility(1800);
    const cacheControl = data.isFallback
      ? 'public, s-maxage=60, stale-while-revalidate=30'
      : 'public, s-maxage=1800, stale-while-revalidate=600';
    return NextResponse.json(data, {
      status: 200,
      headers: {
        ...CORS_HEADERS,
        'Cache-Control': cacheControl,
      },
    });
  } catch (error) {
    console.error('Error in /api/visibility:', error);
    return NextResponse.json(
      { error: 'Failed to compute Matterhorn visibility metrics' },
      { status: 500, headers: { ...CORS_HEADERS, 'Cache-Control': 'no-store' } }
    );
  }
}
