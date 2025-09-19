import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import User from '@/models/User';
import { 
  createApiResponse, 
  createErrorResponse, 
  handleDatabaseError, 
  buildQuery,
  isValidObjectId 
} from '@/lib/db-utils';
import { IUserInput } from '@/types';

// GET /api/users - Get all users
export async function GET(request: Request) {
  try {
    await dbConnect();
    
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search');
    const role = searchParams.get('role');
    const status = searchParams.get('status');
    const email = searchParams.get('email');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    
    // Build query using utility function
    const filters = {
      search,
      role,
      status,
      email
    };
    
    const query = buildQuery(filters);
    
    // Execute query with pagination
    const skip = (page - 1) * limit;
    const users = await User.find(query)
      .sort({ name: 1 })
      .skip(skip)
      .limit(limit)
      .populate('booksBorrowed', 'title author')
      .lean();
    
    // Get total count for pagination
    const total = await User.countDocuments(query);
    const totalPages = Math.ceil(total / limit);
    
    return createApiResponse(users, 'Users retrieved successfully', 200);
    
  } catch (error) {
    console.error('Error fetching users:', error);
    return handleDatabaseError(error);
  }
}

// POST /api/users - Create a new user
export async function POST(request: Request) {
  try {
    await dbConnect();
    
    const body: IUserInput = await request.json();
    
    // Validate required fields
    const requiredFields = ['name', 'email', 'role'];
    const validationErrors = [];
    
    for (const field of requiredFields) {
      if (!body[field] || (typeof body[field] === 'string' && body[field].trim() === '')) {
        validationErrors.push(`${field.charAt(0).toUpperCase() + field.slice(1)} is required`);
      }
    }
    
    if (validationErrors.length > 0) {
      return createErrorResponse('Validation failed', 400, validationErrors);
    }
    
    // Check if user with same email already exists
    const existingUser = await User.findOne({ email: body.email.toLowerCase() });
    if (existingUser) {
      return createErrorResponse('User with this email already exists', 409);
    }
    
    // Set default values
    body.membershipDate = body.membershipDate || new Date();
    body.membershipStatus = 'active';
    
    const newUser = await User.create(body);
    
    return createApiResponse(newUser, 'User created successfully', 201);
    
  } catch (error) {
    console.error('Error creating user:', error);
    return handleDatabaseError(error);
  }
}

// PUT /api/users/[id] - Update a user
export async function PUT(request: Request) {
  try {
    await dbConnect();
    
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    
    if (!id) {
      return createErrorResponse('User ID is required', 400);
    }
    
    if (!isValidObjectId(id)) {
      return createErrorResponse('Invalid user ID format', 400);
    }
    
    const body: Partial<IUserInput> = await request.json();
    
    // Check if user exists
    const existingUser = await User.findById(id);
    if (!existingUser) {
      return createErrorResponse('User not found', 404);
    }
    
    // Check if email is being changed and if it conflicts with existing user
    if (body.email && body.email !== existingUser.email) {
      const userWithSameEmail = await User.findOne({ email: body.email.toLowerCase() });
      if (userWithSameEmail) {
        return createErrorResponse('User with this email already exists', 409);
      }
    }
    
    // Update the user
    const updatedUser = await User.findByIdAndUpdate(
      id,
      { ...body },
      { new: true, runValidators: true }
    ).populate('booksBorrowed', 'title author');
    
    return createApiResponse(updatedUser, 'User updated successfully');
    
  } catch (error) {
    console.error('Error updating user:', error);
    return handleDatabaseError(error);
  }
}

// DELETE /api/users/[id] - Delete a user
export async function DELETE(request: Request) {
  try {
    await dbConnect();
    
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    
    if (!id) {
      return createErrorResponse('User ID is required', 400);
    }
    
    if (!isValidObjectId(id)) {
      return createErrorResponse('Invalid user ID format', 400);
    }
    
    // Check if user exists
    const user = await User.findById(id);
    if (!user) {
      return createErrorResponse('User not found', 404);
    }
    
    // Check if user has borrowed books
    if (user.booksBorrowed.length > 0) {
      return createErrorResponse(
        `Cannot delete user with ${user.booksBorrowed.length} borrowed books`,
        400
      );
    }
    
    // Check if user has outstanding fines
    if (user.fineAmount > 0) {
      return createErrorResponse(
        `Cannot delete user with outstanding fine of $${user.fineAmount}`,
        400
      );
    }
    
    await User.findByIdAndDelete(id);
    
    return createApiResponse(null, 'User deleted successfully');
    
  } catch (error) {
    console.error('Error deleting user:', error);
    return handleDatabaseError(error);
  }
}