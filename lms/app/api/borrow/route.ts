import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Book from '@/models/Book';
import User from '@/models/User';
import BorrowRecord from '@/models/BorrowRecord';
import { 
  createApiResponse, 
  createErrorResponse, 
  handleDatabaseError, 
  isValidObjectId 
} from '@/lib/db-utils';
import { IBorrowRecordInput } from '@/types';

// GET /api/borrow - Get all borrowing records
export async function GET(request: Request) {
  try {
    await dbConnect();
    
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const bookId = searchParams.get('bookId');
    const status = searchParams.get('status');
    const type = searchParams.get('type'); // 'overdue', 'due-soon', or default
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    
    let query: any = {};
    
    // Handle different types of queries
    if (type === 'overdue') {
      query = {
        returnDate: null,
        dueDate: { $lt: new Date() }
      };
    } else if (type === 'due-soon') {
      const threeDaysFromNow = new Date();
      threeDaysFromNow.setDate(threeDaysFromNow.getDate() + 3);
      
      query = {
        returnDate: null,
        dueDate: { $lte: threeDaysFromNow, $gte: new Date() }
      };
    } else {
      // Regular query
      if (userId) {
        if (!isValidObjectId(userId)) {
          return createErrorResponse('Invalid user ID format', 400);
        }
        query.userId = userId;
      }
      
      if (bookId) {
        if (!isValidObjectId(bookId)) {
          return createErrorResponse('Invalid book ID format', 400);
        }
        query.bookId = bookId;
      }
      
      if (status) {
        query.status = status;
      }
    }
    
    // Execute query with pagination
    const skip = (page - 1) * limit;
    const borrowRecords = await BorrowRecord.find(query)
      .populate('userId', 'name email role')
      .populate('bookId', 'title author isbn')
      .populate('librarianId', 'name')
      .sort({ borrowDate: -1 })
      .skip(skip)
      .limit(limit)
      .lean();
    
    // Get total count for pagination
    const total = await BorrowRecord.countDocuments(query);
    const totalPages = Math.ceil(total / limit);
    
    return createApiResponse(borrowRecords, 'Borrow records retrieved successfully', 200);
    
  } catch (error) {
    console.error('Error fetching borrow records:', error);
    return handleDatabaseError(error);
  }
}

// POST /api/borrow - Borrow a book
export async function POST(request: Request) {
  try {
    await dbConnect();
    
    const body: IBorrowRecordInput = await request.json();
    const { userId, bookId, librarianId } = body;
    
    // Validate input
    if (!userId || !bookId) {
      return createErrorResponse('User ID and Book ID are required', 400);
    }
    
    if (!isValidObjectId(userId) || !isValidObjectId(bookId)) {
      return createErrorResponse('Invalid user ID or book ID format', 400);
    }
    
    // Check if user exists
    const user = await User.findById(userId);
    if (!user) {
      return createErrorResponse('User not found', 404);
    }
    
    // Check if book exists
    const book = await Book.findById(bookId);
    if (!book) {
      return createErrorResponse('Book not found', 404);
    }
    
    // Check if book is available
    if (book.availableCopies <= 0) {
      return createErrorResponse('No copies available for borrowing', 400);
    }
    
    // Check if user has already borrowed this book
    const existingBorrow = await BorrowRecord.findOne({
      userId,
      bookId,
      returnDate: null,
      status: { $in: ['borrowed', 'overdue'] }
    });
    
    if (existingBorrow) {
      return createErrorResponse('User has already borrowed this book', 400);
    }
    
    // Check if user has reached maximum books limit
    if (user.booksBorrowed.length >= user.maxBooksAllowed) {
      return createErrorResponse(
        `Maximum books allowed (${user.maxBooksAllowed}) reached`,
        400
      );
    }
    
    // Check if user has outstanding fines
    if (user.fineAmount > 0) {
      return createErrorResponse(
        `Cannot borrow books with outstanding fine of $${user.fineAmount}`,
        400
      );
    }
    
    // Create borrow record
    const borrowDate = new Date();
    const dueDate = new Date();
    dueDate.setDate(borrowDate.getDate() + 14); // 2 weeks borrowing period
    
    const newBorrowRecord = await BorrowRecord.create({
      userId,
      bookId,
      borrowDate,
      dueDate,
      librarianId: librarianId || null,
      status: 'borrowed'
    });
    
    // Update book availability
    await book.borrowCopy();
    
    // Update user's borrowed books
    await user.borrowBook(bookId);
    
    // Populate the response
    const populatedRecord = await BorrowRecord.findById(newBorrowRecord._id)
      .populate('userId', 'name email role')
      .populate('bookId', 'title author isbn')
      .populate('librarianId', 'name');
    
    return createApiResponse(populatedRecord, 'Book borrowed successfully', 201);
    
  } catch (error) {
    console.error('Error borrowing book:', error);
    return handleDatabaseError(error);
  }
}