import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import User from '@/models/User';
import {
  createApiResponse,
  createErrorResponse,
  handleDatabaseError
} from '@/lib/db-utils';
import { verifyToken } from '@/lib/auth-middleware';

// GET /api/users/profile - Get current user profile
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

    // Get user with populated borrowed books
    const user = await User.findById(decoded.userId)
      .populate('booksBorrowed', 'title author')
      .select('-password');

    if (!user) {
      return createErrorResponse('User not found', 404);
    }

    return createApiResponse(user, 'Profile retrieved successfully');

  } catch (error) {
    console.error('Error fetching profile:', error);
    return handleDatabaseError(error);
  }
}

// PUT /api/users/profile - Update current user profile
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

    const body = await request.json();
    const { name, phone, address } = body;

    // Validate input
    if (!name || name.trim().length === 0) {
      return createErrorResponse('Name is required', 400);
    }

    // Update user
    const updateData: any = {
      name: name.trim()
    };

    if (phone !== undefined) {
      updateData.phone = phone ? phone.trim() : undefined;
    }

    if (address !== undefined) {
      updateData.address = address ? {
        street: address.street ? address.street.trim() : undefined,
        city: address.city ? address.city.trim() : undefined,
        state: address.state ? address.state.trim() : undefined,
        zipCode: address.zipCode ? address.zipCode.trim() : undefined
      } : undefined;
    }

    const user = await User.findByIdAndUpdate(
      decoded.userId,
      updateData,
      { new: true, runValidators: true }
    ).select('-password');

    if (!user) {
      return createErrorResponse('User not found', 404);
    }

    return createApiResponse(user, 'Profile updated successfully');

  } catch (error) {
    console.error('Error updating profile:', error);
    return handleDatabaseError(error);
  }
}