import { NextRequest } from 'next/server';
import jwt from 'jsonwebtoken';
import { createErrorResponse } from '@/lib/db-utils';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

export interface AuthenticatedUser {
  userId: string;
  email: string;
  role: 'member' | 'librarian' | 'admin';
}

export function verifyToken(token: string): AuthenticatedUser | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    return {
      userId: decoded.userId,
      email: decoded.email,
      role: decoded.role
    };
  } catch (error) {
    return null;
  }
}

export function extractTokenFromRequest(request: NextRequest): string | null {
  const authHeader = request.headers.get('authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.substring(7);
  }
  return null;
}

export function requireAuth(request: NextRequest): AuthenticatedUser | Response {
  const token = extractTokenFromRequest(request);
  
  if (!token) {
    return createErrorResponse('Authentication token required', 401);
  }
  
  const user = verifyToken(token);
  if (!user) {
    return createErrorResponse('Invalid or expired token', 401);
  }
  
  return user;
}

export function requireRole(
  request: NextRequest, 
  allowedRoles: string[]
): AuthenticatedUser | Response {
  const authResult = requireAuth(request);
  
  if (authResult instanceof Response) {
    return authResult; // Return error response
  }
  
  const user = authResult as AuthenticatedUser;
  
  if (!allowedRoles.includes(user.role)) {
    return createErrorResponse('Insufficient permissions', 403);
  }
  
  return user;
}

// Middleware wrapper for API routes
export function withAuth(
  handler: (request: NextRequest, user: AuthenticatedUser) => Promise<Response>,
  allowedRoles?: string[]
) {
  return async (request: NextRequest) => {
    let authResult: AuthenticatedUser | Response;
    
    if (allowedRoles) {
      authResult = requireRole(request, allowedRoles);
    } else {
      authResult = requireAuth(request);
    }
    
    if (authResult instanceof Response) {
      return authResult; // Return error response
    }
    
    const user = authResult as AuthenticatedUser;
    return handler(request, user);
  };
}