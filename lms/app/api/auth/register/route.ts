import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import User from '@/models/User';
import {
  createApiResponse,
  createErrorResponse,
  handleDatabaseError
} from '@/lib/db-utils';
import bcrypt from 'bcryptjs';

// POST /api/auth/register - User registration
export async function POST(request: Request) {
  try {
    await dbConnect();

    const body = await request.json();
    const { name, email, password, phone, address } = body;

    // Validate input
    if (!name || !email || !password) {
      return createErrorResponse('Name, email, and password are required', 400);
    }

    if (password.length < 6) {
      return createErrorResponse('Password must be at least 6 characters long', 400);
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return createErrorResponse('User with this email already exists', 409);
    }

    // Hash password
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Create new user
    const newUser = new User({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password: hashedPassword,
      phone: phone?.trim(),
      address: address ? {
        street: address.street?.trim(),
        city: address.city?.trim(),
        state: address.state?.trim(),
        zipCode: address.zipCode?.trim()
      } : undefined,
      role: 'member', // Default role
      membershipStatus: 'active'
    });

    await newUser.save();

    // Return success response (without password)
    const userData = {
      _id: newUser._id,
      name: newUser.name,
      email: newUser.email,
      role: newUser.role,
      membershipStatus: newUser.membershipStatus,
      maxBooksAllowed: newUser.maxBooksAllowed,
      fineAmount: newUser.fineAmount
    };

    return createApiResponse(userData, 'User registered successfully', 201);

  } catch (error) {
    console.error('Error during registration:', error);
    return handleDatabaseError(error);
  }
}