import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Fine from '@/models/Fine';
import User from '@/models/User';
import {
  createApiResponse,
  createErrorResponse,
  handleDatabaseError
} from '@/lib/db-utils';
import { verifyToken } from '@/lib/auth-middleware';

// POST /api/fines/pay/[id] - Pay a specific fine
export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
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

    const fineId = params.id;

    // Find the fine and ensure it belongs to the current user
    const fine = await Fine.findOne({
      _id: fineId,
      user: decoded.userId,
      status: 'pending'
    });

    if (!fine) {
      return createErrorResponse('Fine not found or already paid', 404);
    }

    // Check if user has enough balance (assuming fine amount is deducted from user balance)
    // For now, we'll just mark it as paid
    fine.status = 'paid';
    fine.paidAt = new Date();
    await fine.save();

    // Update user's fine amount
    await User.findByIdAndUpdate(decoded.userId, {
      $inc: { fineAmount: -fine.amount }
    });

    return createApiResponse(fine, 'Fine paid successfully');

  } catch (error) {
    console.error('Error paying fine:', error);
    return handleDatabaseError(error);
  }
}