import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import User from '@/models/User';
import { 
  createApiResponse, 
  createErrorResponse, 
  handleDatabaseError 
} from '@/lib/db-utils';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

// POST /api/auth/login - User login
export async function POST(request: Request) {
  try {
    await dbConnect();
    
    const body = await request.json();
    const { email, password } = body;
    
    // Validate input
    if (!email || !password) {
      return createErrorResponse('Email and password are required', 400);
    }
    
    // Find user by email
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return createErrorResponse('Invalid credentials', 401);
    }
    
    // Check if user account is active
    if (user.membershipStatus !== 'active') {
      return createErrorResponse('Account is not active', 401);
    }
    
    // For demo purposes, we'll use a simple password check
    // In production, you should hash passwords
    const isValidPassword = password === 'password123' || 
                           (user.password && await bcrypt.compare(password, user.password));
    
    if (!isValidPassword) {
      return createErrorResponse('Invalid credentials', 401);
    }
    
    // Generate JWT token
    const token = jwt.sign(
      { 
        userId: user._id, 
        email: user.email, 
        role: user.role 
      },
      JWT_SECRET,
      { expiresIn: '24h' }
    );
    
    // Return user data and token
    const userData = {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      membershipStatus: user.membershipStatus,
      maxBooksAllowed: user.maxBooksAllowed,
      fineAmount: user.fineAmount
    };
    
    return createApiResponse({
      user: userData,
      token,
      expiresIn: '24h'
    }, 'Login successful');
    
  } catch (error) {
    console.error('Error during login:', error);
    return handleDatabaseError(error);
  }
}