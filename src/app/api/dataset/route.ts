import { NextResponse } from 'next/server';
import { generateDataset } from '@/data/generator';

// Server endpoint for the dataset. Replace the generator with real queries
// (Supabase, data warehouse, ERP…) to feed the dashboard with production data.
export const dynamic = 'force-dynamic';

let cache: ReturnType<typeof generateDataset> | null = null;

export async function GET() {
  if (!cache) cache = generateDataset();
  return NextResponse.json({ ...cache, generatedAt: new Date().toISOString() }, { headers: { 'Cache-Control': 'no-store' } });
}
