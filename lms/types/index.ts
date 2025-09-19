import { Document, Types } from 'mongoose';

// Base interfaces
export interface IBaseDocument extends Document {
  createdAt: Date;
  updatedAt: Date;
}

// Book interfaces
export interface IBook extends IBaseDocument {
  title: string;
  author: string;
  isbn?: string;
  publishedYear?: number;
  genre: string;
  totalCopies: number;
  availableCopies: number;
  description?: string;
  coverImage?: string;
  location?: string;
  borrowedCopies: number; // Virtual field
}

export interface IBookInput {
  title: string;
  author: string;
  isbn?: string;
  publishedYear?: number;
  genre: string;
  totalCopies: number;
  availableCopies?: number;
  description?: string;
  coverImage?: string;
  location?: string;
  [key: string]: any; // Allow string indexing
}

// User interfaces
export interface IUser extends IBaseDocument {
  name: string;
  email: string;
  role: 'member' | 'librarian' | 'admin';
  membershipDate: Date;
  booksBorrowed: Types.ObjectId[];
  phone?: string;
  address?: {
    street?: string;
    city?: string;
    state?: string;
    zipCode?: string;
  };
  membershipStatus: 'active' | 'suspended' | 'expired';
  maxBooksAllowed: number;
  fineAmount: number;
  fullAddress: string; // Virtual field
  currentBorrowedCount: number; // Virtual field
}

export interface IUserInput {
  name: string;
  email: string;
  role: 'member' | 'librarian' | 'admin';
  membershipDate?: Date;
  phone?: string;
  address?: {
    street?: string;
    city?: string;
    state?: string;
    zipCode?: string;
  };
  membershipStatus?: 'active' | 'suspended' | 'expired';
  maxBooksAllowed?: number;
  fineAmount?: number;
  [key: string]: any; // Allow string indexing
}

// Borrow Record interfaces
export interface IBorrowRecord extends IBaseDocument {
  userId: Types.ObjectId;
  bookId: Types.ObjectId;
  borrowDate: Date;
  dueDate: Date;
  returnDate?: Date;
  status: 'borrowed' | 'returned' | 'overdue' | 'lost';
  fineAmount: number;
  notes?: string;
  librarianId?: Types.ObjectId;
  renewalCount: number;
  daysOverdue: number; // Virtual field
  isOverdue: boolean; // Virtual field
  daysUntilDue: number | null; // Virtual field
}

export interface IBorrowRecordInput {
  userId: string;
  bookId: string;
  borrowDate?: Date;
  dueDate?: Date;
  librarianId?: string;
  notes?: string;
}

// API Response interfaces
export interface ApiResponse<T = any> {
  data?: T;
  error?: string;
  message?: string;
  details?: string[];
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// Search and filter interfaces
export interface BookFilters {
  search?: string;
  genre?: string;
  available?: boolean;
  author?: string;
  publishedYear?: number;
}

export interface UserFilters {
  search?: string;
  role?: string;
  status?: string;
  email?: string;
}

export interface BorrowFilters {
  userId?: string;
  bookId?: string;
  status?: string;
  type?: 'overdue' | 'due-soon';
}

// Error types
export interface ValidationError {
  field: string;
  message: string;
}

export interface DatabaseError {
  code: number;
  message: string;
  details?: ValidationError[];
}
