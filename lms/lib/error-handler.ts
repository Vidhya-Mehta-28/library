import { NextResponse } from 'next/server';
import { createErrorResponse } from '@/lib/db-utils';
import AuditLog from '@/models/AuditLog';

// Error types
export enum ErrorType {
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  AUTHENTICATION_ERROR = 'AUTHENTICATION_ERROR',
  AUTHORIZATION_ERROR = 'AUTHORIZATION_ERROR',
  NOT_FOUND_ERROR = 'NOT_FOUND_ERROR',
  CONFLICT_ERROR = 'CONFLICT_ERROR',
  RATE_LIMIT_ERROR = 'RATE_LIMIT_ERROR',
  DATABASE_ERROR = 'DATABASE_ERROR',
  INTERNAL_ERROR = 'INTERNAL_ERROR',
  BUSINESS_LOGIC_ERROR = 'BUSINESS_LOGIC_ERROR'
}

// Custom error class
export class LMSError extends Error {
  public type: ErrorType;
  public statusCode: number;
  public details?: string[];
  public originalError?: Error;

  constructor(
    type: ErrorType,
    message: string,
    statusCode: number = 500,
    details?: string[],
    originalError?: Error
  ) {
    super(message);
    this.name = 'LMSError';
    this.type = type;
    this.statusCode = statusCode;
    this.details = details;
    this.originalError = originalError;
  }
}

// Specific error classes
export class ValidationError extends LMSError {
  constructor(message: string, details?: string[]) {
    super(ErrorType.VALIDATION_ERROR, message, 400, details);
  }
}

export class AuthenticationError extends LMSError {
  constructor(message: string = 'Authentication required') {
    super(ErrorType.AUTHENTICATION_ERROR, message, 401);
  }
}

export class AuthorizationError extends LMSError {
  constructor(message: string = 'Insufficient permissions') {
    super(ErrorType.AUTHORIZATION_ERROR, message, 403);
  }
}

export class NotFoundError extends LMSError {
  constructor(resource: string) {
    super(ErrorType.NOT_FOUND_ERROR, `${resource} not found`, 404);
  }
}

export class ConflictError extends LMSError {
  constructor(message: string) {
    super(ErrorType.CONFLICT_ERROR, message, 409);
  }
}

export class BusinessLogicError extends LMSError {
  constructor(message: string, details?: string[]) {
    super(ErrorType.BUSINESS_LOGIC_ERROR, message, 400, details);
  }
}

export class RateLimitError extends LMSError {
  constructor(message: string = 'Rate limit exceeded') {
    super(ErrorType.RATE_LIMIT_ERROR, message, 429);
  }
}

// Error handler middleware
export function withErrorHandler(
  handler: (...args: any[]) => Promise<Response>
) {
  return async (...args: any[]): Promise<Response> => {
    try {
      return await handler(...args);
    } catch (error) {
      return handleError(error, args[0]); // Pass request as first argument
    }
  };
}

// Main error handling function
export async function handleError(error: any, request?: Request): Promise<Response> {
  console.error('Error occurred:', {
    name: error.name,
    message: error.message,
    stack: error.stack,
    type: error.type || 'UNKNOWN',
    url: request?.url,
    method: request?.method
  });

  // Log error to audit system if possible
  try {
    if (request && error instanceof LMSError) {
      // Extract user info from request if available (you'd implement this based on your auth system)
      const userId = extractUserIdFromRequest(request);
      
      if (userId) {
        await AuditLog.create({
          userId,
          action: 'ERROR_OCCURRED',
          resourceType: 'System',
          details: {
            errorType: error.type,
            errorMessage: error.message,
            url: request.url,
            method: request.method
          },
          success: false,
          errorMessage: error.message,
          ipAddress: request.headers.get('x-forwarded-for') || 'unknown',
          userAgent: request.headers.get('user-agent') || 'unknown'
        });
      }
    }
  } catch (auditError) {
    console.error('Failed to log error to audit system:', auditError);
  }

  // Handle different error types
  if (error instanceof LMSError) {
    return createErrorResponse(error.message, error.statusCode, error.details);
  }

  // Handle Mongoose validation errors
  if (error.name === 'ValidationError') {
    const details = Object.values(error.errors).map((err: any) => err.message);
    return createErrorResponse('Validation failed', 400, details);
  }

  // Handle Mongoose duplicate key errors
  if (error.code === 11000) {
    const field = Object.keys(error.keyPattern || {})[0] || 'field';
    return createErrorResponse(
      `${field.charAt(0).toUpperCase() + field.slice(1)} already exists`,
      409
    );
  }

  // Handle Mongoose cast errors
  if (error.name === 'CastError') {
    return createErrorResponse('Invalid ID format', 400);
  }

  // Handle JSON parsing errors
  if (error instanceof SyntaxError && error.message.includes('JSON')) {
    return createErrorResponse('Invalid JSON in request body', 400);
  }

  // Handle MongoDB connection errors
  if (error.name === 'MongoNetworkError' || error.name === 'MongooseServerSelectionError') {
    return createErrorResponse('Database connection failed', 503);
  }

  // Handle timeout errors
  if (error.name === 'MongooseTimeoutError' || error.code === 'ETIMEDOUT') {
    return createErrorResponse('Request timeout', 408);
  }

  // Default internal server error
  return createErrorResponse(
    process.env.NODE_ENV === 'production' 
      ? 'Internal server error' 
      : error.message || 'Unknown error occurred',
    500
  );
}

// Helper function to extract user ID from request
function extractUserIdFromRequest(request: Request): string | null {
  try {
    // This would depend on your authentication implementation
    // For now, return null as we don't have the auth token parsing here
    return null;
  } catch {
    return null;
  }
}

// Async error wrapper for route handlers
export function asyncHandler(
  handler: (request: Request, ...args: any[]) => Promise<Response>
) {
  return async (request: Request, ...args: any[]): Promise<Response> => {
    try {
      return await handler(request, ...args);
    } catch (error) {
      return handleError(error, request);
    }
  };
}

// Error boundary for critical operations
export async function withErrorBoundary<T>(
  operation: () => Promise<T>,
  fallback?: T,
  onError?: (error: Error) => void
): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    console.error('Error in critical operation:', error);
    
    if (onError) {
      onError(error as Error);
    }
    
    if (fallback !== undefined) {
      return fallback;
    }
    
    throw error;
  }
}

// Retry mechanism for database operations
export async function withRetry<T>(
  operation: () => Promise<T>,
  maxRetries: number = 3,
  delay: number = 1000
): Promise<T> {
  let lastError: Error | null = null;
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error as Error;
      
      // Don't retry on validation or business logic errors
      if (error instanceof ValidationError ||
          error instanceof BusinessLogicError ||
          error instanceof AuthenticationError ||
          error instanceof AuthorizationError) {
        throw error;
      }
      
      if (attempt === maxRetries) {
        break;
      }
      
      console.warn(`Operation failed (attempt ${attempt}/${maxRetries}):`, error);
      await new Promise(resolve => setTimeout(resolve, delay * attempt));
    }
  }
  
  throw new LMSError(
    ErrorType.INTERNAL_ERROR,
    `Operation failed after ${maxRetries} attempts: ${lastError?.message || 'Unknown error'}`,
    500,
    undefined,
    lastError || undefined
  );
}

// Health check function
export async function healthCheck(): Promise<{
  status: 'healthy' | 'unhealthy';
  checks: Record<string, { status: 'pass' | 'fail'; message?: string }>;
}> {
  const checks: Record<string, { status: 'pass' | 'fail'; message?: string }> = {};
  
  // Database connectivity check
  try {
    const dbConnect = (await import('@/lib/mongodb')).default;
    await dbConnect();
    checks.database = { status: 'pass' };
  } catch (error) {
    checks.database = { 
      status: 'fail', 
      message: error instanceof Error ? error.message : 'Unknown error' 
    };
  }
  
  // Memory usage check
  const memUsage = process.memoryUsage();
  const memUsageMB = memUsage.heapUsed / 1024 / 1024;
  checks.memory = {
    status: memUsageMB < 500 ? 'pass' : 'fail', // 500MB threshold
    message: `${memUsageMB.toFixed(2)}MB used`
  };
  
  // Overall status
  const allPassed = Object.values(checks).every(check => check.status === 'pass');
  
  return {
    status: allPassed ? 'healthy' : 'unhealthy',
    checks
  };
}