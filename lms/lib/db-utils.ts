import { NextResponse } from 'next/server';
import { Types } from 'mongoose';
import { ApiResponse, ValidationError } from '@/types';

// Utility function to create consistent API responses
export function createApiResponse<T>(
  data?: T,
  message?: string,
  status: number = 200
): NextResponse<ApiResponse<T>> {
  const response: ApiResponse<T> = {};
  
  if (data !== undefined) {
    response.data = data;
  }
  
  if (message) {
    response.message = message;
  }
  
  return NextResponse.json(response, { status });
}

// Utility function to create error responses
export function createErrorResponse(
  error: string,
  status: number = 500,
  details?: string[]
): NextResponse<ApiResponse> {
  const response: ApiResponse = {
    error,
    details
  };
  
  return NextResponse.json(response, { status });
}

// Utility function to validate MongoDB ObjectId
export function isValidObjectId(id: string): boolean {
  return Types.ObjectId.isValid(id);
}

// Utility function to validate required fields
export function validateRequiredFields(
  body: any,
  requiredFields: string[]
): ValidationError[] {
  const errors: ValidationError[] = [];
  
  for (const field of requiredFields) {
    if (!body[field] || (typeof body[field] === 'string' && body[field].trim() === '')) {
      errors.push({
        field,
        message: `${field.charAt(0).toUpperCase() + field.slice(1)} is required`
      });
    }
  }
  
  return errors;
}

// Utility function to handle database errors
export function handleDatabaseError(error: any): NextResponse<ApiResponse> {
  console.error('Database error:', error);
  
  if (error.name === 'ValidationError') {
    const validationErrors = Object.values(error.errors).map((err: any) => err.message);
    return createErrorResponse('Validation failed', 400, validationErrors);
  }
  
  if (error.code === 11000) {
    const field = Object.keys(error.keyPattern)[0];
    return createErrorResponse(
      `${field.charAt(0).toUpperCase() + field.slice(1)} already exists`,
      409
    );
  }
  
  if (error.name === 'CastError') {
    return createErrorResponse('Invalid ID format', 400);
  }
  
  return createErrorResponse('Database operation failed', 500);
}

// Utility function to sanitize search queries
export function sanitizeSearchQuery(query: string): string {
  return query.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Utility function to build MongoDB query from filters
export function buildQuery(filters: Record<string, any>): any {
  const query: any = {};
  
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== null && value !== '') {
      if (key === 'search') {
        query.$text = { $search: sanitizeSearchQuery(value) };
      } else if (key === 'available') {
        if (value === 'true') {
          query.availableCopies = { $gt: 0 };
        } else if (value === 'false') {
          query.availableCopies = 0;
        }
      } else if (key === 'publishedYear') {
        query.publishedYear = parseInt(value);
      } else {
        query[key] = value;
      }
    }
  }
  
  return query;
}

// Utility function to paginate results
export function paginateResults<T>(
  results: T[],
  page: number = 1,
  limit: number = 10
) {
  const total = results.length;
  const totalPages = Math.ceil(total / limit);
  const startIndex = (page - 1) * limit;
  const endIndex = startIndex + limit;
  
  return {
    data: results.slice(startIndex, endIndex),
    pagination: {
      page,
      limit,
      total,
      totalPages
    }
  };
}

// Utility function to format dates for display
export function formatDate(date: Date | string): string {
  const d = new Date(date);
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
}

// Utility function to calculate days between dates
export function daysBetween(date1: Date, date2: Date): number {
  const oneDay = 24 * 60 * 60 * 1000;
  return Math.round(Math.abs((date1.getTime() - date2.getTime()) / oneDay));
}

// Utility function to check if date is overdue
export function isOverdue(dueDate: Date): boolean {
  return new Date() > dueDate;
}

// Utility function to calculate fine amount
export function calculateFine(dueDate: Date, dailyRate: number = 0.50): number {
  if (!isOverdue(dueDate)) {
    return 0;
  }
  
  const daysOverdue = daysBetween(new Date(), dueDate);
  return Math.round(daysOverdue * dailyRate * 100) / 100; // Round to 2 decimal places
}
