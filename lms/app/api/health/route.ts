import { NextResponse } from 'next/server';
import { healthCheck } from '@/lib/error-handler';
import { createApiResponse } from '@/lib/db-utils';

// GET /api/health - Health check endpoint
export async function GET() {
  try {
    const health = await healthCheck();
    
    const statusCode = health.status === 'healthy' ? 200 : 503;
    
    return NextResponse.json({
      status: health.status,
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      checks: health.checks,
      version: process.env.npm_package_version || '1.0.0',
      environment: process.env.NODE_ENV || 'development'
    }, { status: statusCode });
    
  } catch (error) {
    return NextResponse.json({
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 503 });
  }
}