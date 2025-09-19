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

// PUT /api/borrow/return - Return a book
export async function PUT(request: Request) {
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
    
    // Find the active borrow record
    const borrowRecord = await BorrowRecord.findOne({
      userId,
      bookId,
      returnDate: null,
      status: { $in: ['borrowed', 'overdue'] }
    });
    
    if (!borrowRecord) {
      return createErrorResponse('Active borrow record not found', 404);
    }
    
    // Return the book
    await borrowRecord.returnBook();
    
    // Update book availability
    const book = await Book.findById(bookId);
    if (book) {
      await book.returnCopy();
    }
    
    // Update user's borrowed books
    const user = await User.findById(userId);
    if (user) {
      await user.returnBook(bookId);
      
      // Add fine if overdue
      if (borrowRecord.fineAmount > 0) {
        await user.addFine(borrowRecord.fineAmount);
      }
    }
    
    // Update librarian ID if provided
    if (librarianId) {
      borrowRecord.librarianId = librarianId;
      await borrowRecord.save();
    }
    
    // Populate the response
    const populatedRecord = await BorrowRecord.findById(borrowRecord._id)
      .populate('userId', 'name email role')
      .populate('bookId', 'title author isbn')
      .populate('librarianId', 'name');
    
    return createApiResponse(populatedRecord, 'Book returned successfully');
    
  } catch (error) {
    console.error('Error returning book:', error);
    return handleDatabaseError(error);
  }
}