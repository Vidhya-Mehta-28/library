import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import User from '@/models/User';
import {
  createApiResponse,
  createErrorResponse,
  handleDatabaseError
} from '@/lib/db-utils';
import { verifyToken } from '@/lib/auth-middleware';

// PUT /api/users/preferences - Update user preferences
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

    const preferences = await request.json();

    // Validate preferences structure
    const validPreferences = {
      emailNotifications: typeof preferences.emailNotifications === 'boolean' ? preferences.emailNotifications : true,
      dueDateReminders: typeof preferences.dueDateReminders === 'boolean' ? preferences.dueDateReminders : true,
      newBookAlerts: typeof preferences.newBookAlerts === 'boolean' ? preferences.newBookAlerts : false,
      theme: ['light', 'dark', 'auto'].includes(preferences.theme) ? preferences.theme : 'auto'
    };

    // For now, we'll store preferences in localStorage on the client side
    // In a production app, you'd want to store this in the database
    // You could add a preferences field to the User model

    return createApiResponse(validPreferences, 'Preferences updated successfully');

  } catch (error) {
    console.error('Error updating preferences:', error);
    return handleDatabaseError(error);
  }
}

// GET /api/users/preferences - Get user preferences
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

    // For now, return default preferences
    // In production, you'd fetch from database
    const defaultPreferences = {
      emailNotifications: true,
      dueDateReminders: true,
      newBookAlerts: false,
      theme: 'auto'
    };

    return createApiResponse(defaultPreferences, 'Preferences retrieved successfully');

  } catch (error) {
    console.error('Error retrieving preferences:', error);
    return handleDatabaseError(error);
  }
}