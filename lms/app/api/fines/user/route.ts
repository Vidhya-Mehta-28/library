import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Fine from '@/models/Fine';
import {
  createApiResponse,
  createErrorResponse,
  handleDatabaseError
} from '@/lib/db-utils';
import { verifyToken } from '@/lib/auth-middleware';

// GET /api/fines/user - Get current user's fines
export async function GET(request: Request) {
  try {
    await dbConnect();

    // Verify token and get user ID
    const authHeader = request.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return createErrorResponse('Authorization token required', 401);
    }

    const token = authHeader.substring(7);
    const decoded = verifyToken(token);
    if (!decoded || !decoded.userId) {
      return createErrorResponse('Invalid token', 401);
    }

    // Get fines for the user
    const fines = await Fine.find({ user: decoded.userId })
      .populate({
        path: 'borrowRecord',
        populate: {
          path: 'book',
          select: 'title author'
        }
      })
      .sort({ createdAt: -1 });

    return createApiResponse(fines, 'Fines retrieved successfully');

  } catch (error) {
    console.error('Error fetching user fines:', error);
    return handleDatabaseError(error);
  }
}