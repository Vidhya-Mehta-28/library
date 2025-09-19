import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import User from '@/models/User';
import BorrowRecord from '@/models/BorrowRecord';
import { 
  createApiResponse, 
  createErrorResponse, 
  handleDatabaseError, 
  isValidObjectId 
} from '@/lib/db-utils';

// GET /api/fines - Get all users with fines
export async function GET(request: Request) {
  try {
    await dbConnect();
    
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    
    let query: any = { fineAmount: { $gt: 0 } };
    
    if (userId) {
      if (!isValidObjectId(userId)) {
        return createErrorResponse('Invalid user ID format', 400);
      }
      query._id = userId;
    }
    
    // Execute query with pagination
    const skip = (page - 1) * limit;
    const usersWithFines = await User.find(query)
      .sort({ fineAmount: -1 })
      .skip(skip)
      .limit(limit)
      .populate('booksBorrowed', 'title author')
      .lean();
    
    // Get total count for pagination
    const total = await User.countDocuments(query);
    const totalPages = Math.ceil(total / limit);
    
    // Calculate total fines
    const totalFinesResult = await User.aggregate([
      { $match: { fineAmount: { $gt: 0 } } },
      { $group: { _id: null, totalFines: { $sum: '$fineAmount' } } }
    ]);
    
    const totalFines = totalFinesResult.length > 0 ? totalFinesResult[0].totalFines : 0;
    
    return createApiResponse({
      users: usersWithFines,
      summary: {
        totalUsers: total,
        totalFines: totalFines,
        page,
        limit,
        totalPages
      }
    }, 'Fines retrieved successfully', 200);
    
  } catch (error) {
    console.error('Error fetching fines:', error);
    return handleDatabaseError(error);
  }
}

// POST /api/fines - Add fine to user
export async function POST(request: Request) {
  try {
    await dbConnect();
    
    const body = await request.json();
    const { userId, amount, reason } = body;
    
    // Validate input
    if (!userId || !amount) {
      return createErrorResponse('User ID and amount are required', 400);
    }
    
    if (!isValidObjectId(userId)) {
      return createErrorResponse('Invalid user ID format', 400);
    }
    
    if (amount <= 0) {
      return createErrorResponse('Fine amount must be greater than 0', 400);
    }
    
    // Find user
    const user = await User.findById(userId);
    if (!user) {
      return createErrorResponse('User not found', 404);
    }
    
    // Add fine
    await user.addFine(amount);
    
    // Create a record of the fine (you might want to create a separate Fine model for this)
    // For now, we'll just return the updated user
    
    return createApiResponse(user, `Fine of $${amount} added successfully`);
    
  } catch (error) {
    console.error('Error adding fine:', error);
    return handleDatabaseError(error);
  }
}