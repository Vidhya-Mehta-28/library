import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import User from '@/models/User';
import {
  createApiResponse,
  createErrorResponse,
  handleDatabaseError
} from '@/lib/db-utils';
import { verifyToken } from '@/lib/auth-middleware';
import bcrypt from 'bcryptjs';

// PUT /api/users/change-password - Change user password
export async function PUT(request: Request) {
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

    const { currentPassword, newPassword } = await request.json();

    // Validate input
    if (!currentPassword || !newPassword) {
      return createErrorResponse('Current password and new password are required', 400);
    }

    if (newPassword.length < 6) {
      return createErrorResponse('New password must be at least 6 characters long', 400);
    }

    // Find user
    const user = await User.findById(decoded.userId);
    if (!user) {
      return createErrorResponse('User not found', 404);
    }

    // Verify current password
    const isCurrentPasswordValid = user.password && await bcrypt.compare(currentPassword, user.password);
    if (!isCurrentPasswordValid) {
      return createErrorResponse('Current password is incorrect', 400);
    }

    // Hash new password
    const saltRounds = 12;
    const hashedNewPassword = await bcrypt.hash(newPassword, saltRounds);

    // Update password
    user.password = hashedNewPassword;
    await user.save();

    return createApiResponse({ message: 'Password changed successfully' }, 'Password updated successfully');

  } catch (error) {
    console.error('Error changing password:', error);
    return handleDatabaseError(error);
  }
}