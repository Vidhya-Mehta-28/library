import { NextRequest } from 'next/server';
import { createErrorResponse } from '@/lib/db-utils';

// Validation schemas
export const bookValidationSchema = {
  title: { required: true, type: 'string', minLength: 1, maxLength: 200 },
  author: { required: true, type: 'string', minLength: 1, maxLength: 100 },
  isbn: { required: false, type: 'string', maxLength: 20, pattern: /^[\d-X]+$/ },
  publishedYear: { required: false, type: 'number', min: 1000, max: new Date().getFullYear() + 1 },
  genre: { 
    required: true, 
    type: 'string', 
    enum: [
      'Fiction', 'Non-Fiction', 'Science', 'History', 'Biography', 
      'Technology', 'Philosophy', 'Poetry', 'Mystery', 'Romance',
      'Fantasy', 'Science Fiction', 'Horror', 'Comedy', 'Drama'
    ]
  },
  totalCopies: { required: true, type: 'number', min: 1, max: 1000 },
  availableCopies: { required: false, type: 'number', min: 0 },
  description: { required: false, type: 'string', maxLength: 1000 },
  location: { required: false, type: 'string', maxLength: 100 }
};

export const userValidationSchema = {
  name: { required: true, type: 'string', minLength: 1, maxLength: 100 },
  email: { 
    required: true, 
    type: 'string', 
    pattern: /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/ 
  },
  role: { 
    required: true, 
    type: 'string', 
    enum: ['member', 'librarian', 'admin'] 
  },
  phone: { required: false, type: 'string', maxLength: 20 },
  membershipStatus: { 
    required: false, 
    type: 'string', 
    enum: ['active', 'suspended', 'expired'] 
  },
  maxBooksAllowed: { required: false, type: 'number', min: 1, max: 20 },
  fineAmount: { required: false, type: 'number', min: 0 }
};

export const borrowValidationSchema = {
  userId: { required: true, type: 'string', pattern: /^[0-9a-fA-F]{24}$/ },
  bookId: { required: true, type: 'string', pattern: /^[0-9a-fA-F]{24}$/ },
  librarianId: { required: false, type: 'string', pattern: /^[0-9a-fA-F]{24}$/ },
  notes: { required: false, type: 'string', maxLength: 500 }
};

// Validation function
export function validateData(data: any, schema: any): string[] {
  const errors: string[] = [];
  
  // Check required fields
  for (const [field, rules] of Object.entries(schema)) {
    const value = data[field];
    const fieldRules = rules as any;
    
    // Required field check
    if (fieldRules.required && (value === undefined || value === null || value === '')) {
      errors.push(`${field} is required`);
      continue;
    }
    
    // Skip validation if field is not provided and not required
    if (value === undefined || value === null || value === '') {
      continue;
    }
    
    // Type validation
    if (fieldRules.type) {
      if (fieldRules.type === 'string' && typeof value !== 'string') {
        errors.push(`${field} must be a string`);
        continue;
      }
      if (fieldRules.type === 'number' && typeof value !== 'number') {
        errors.push(`${field} must be a number`);
        continue;
      }
      if (fieldRules.type === 'boolean' && typeof value !== 'boolean') {
        errors.push(`${field} must be a boolean`);
        continue;
      }
    }
    
    // String validations
    if (typeof value === 'string') {
      if (fieldRules.minLength && value.length < fieldRules.minLength) {
        errors.push(`${field} must be at least ${fieldRules.minLength} characters long`);
      }
      if (fieldRules.maxLength && value.length > fieldRules.maxLength) {
        errors.push(`${field} cannot be more than ${fieldRules.maxLength} characters long`);
      }
      if (fieldRules.pattern && !fieldRules.pattern.test(value)) {
        errors.push(`${field} format is invalid`);
      }
    }
    
    // Number validations
    if (typeof value === 'number') {
      if (fieldRules.min && value < fieldRules.min) {
        errors.push(`${field} must be at least ${fieldRules.min}`);
      }
      if (fieldRules.max && value > fieldRules.max) {
        errors.push(`${field} cannot be more than ${fieldRules.max}`);
      }
    }
    
    // Enum validation
    if (fieldRules.enum && !fieldRules.enum.includes(value)) {
      errors.push(`${field} must be one of: ${fieldRules.enum.join(', ')}`);
    }
  }
  
  return errors;
}

// Middleware wrapper for validation
export function withValidation(
  handler: (request: NextRequest, body: any) => Promise<Response>,
  schema: any
) {
  return async (request: NextRequest) => {
    try {
      const body = await request.json();
      const errors = validateData(body, schema);
      
      if (errors.length > 0) {
        return createErrorResponse('Validation failed', 400, errors);
      }
      
      return handler(request, body);
    } catch (error) {
      if (error instanceof SyntaxError) {
        return createErrorResponse('Invalid JSON in request body', 400);
      }
      throw error;
    }
  };
}

// Sanitization functions
export function sanitizeString(str: string): string {
  return str.trim().replace(/[<>]/g, '');
}

export function sanitizeEmail(email: string): string {
  return email.toLowerCase().trim();
}

export function sanitizePhone(phone: string): string {
  return phone.replace(/[^\d+\-\s()]/g, '');
}

// Data sanitization middleware
export function sanitizeData(data: any): any {
  const sanitized = { ...data };
  
  for (const [key, value] of Object.entries(sanitized)) {
    if (typeof value === 'string') {
      if (key === 'email') {
        sanitized[key] = sanitizeEmail(value);
      } else if (key === 'phone') {
        sanitized[key] = sanitizePhone(value);
      } else {
        sanitized[key] = sanitizeString(value);
      }
    }
  }
  
  return sanitized;
}

// Rate limiting (simple in-memory implementation)
const rateLimitStore = new Map<string, { count: number; resetTime: number }>();

export function rateLimit(
  maxRequests: number = 100,
  windowMs: number = 15 * 60 * 1000 // 15 minutes
) {
  return (request: NextRequest) => {
    const ip = request.headers.get('x-forwarded-for') || 
               request.headers.get('x-real-ip') || 
               'unknown';
    
    const now = Date.now();
    const windowStart = now - windowMs;
    
    // Clean up old entries
    for (const [key, data] of rateLimitStore.entries()) {
      if (data.resetTime < windowStart) {
        rateLimitStore.delete(key);
      }
    }
    
    const current = rateLimitStore.get(ip) || { count: 0, resetTime: now + windowMs };
    
    if (current.count >= maxRequests && current.resetTime > now) {
      return createErrorResponse(
        'Too many requests. Please try again later.',
        429,
        [`Rate limit exceeded. Try again in ${Math.ceil((current.resetTime - now) / 1000)} seconds`]
      );
    }
    
    current.count++;
    rateLimitStore.set(ip, current);
    
    return null; // No error, continue processing
  };
}

// Security headers middleware
export function addSecurityHeaders(response: Response): Response {
  const headers = new Headers(response.headers);
  
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('X-Frame-Options', 'DENY');
  headers.set('X-XSS-Protection', '1; mode=block');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  headers.set('Content-Security-Policy', "default-src 'self'");
  
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}