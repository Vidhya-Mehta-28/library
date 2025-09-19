import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import BorrowRecord from '@/models/BorrowRecord';
import User from '@/models/User';
import { 
  createApiResponse, 
  createErrorResponse, 
  handleDatabaseError, 
  isValidObjectId 
} from '@/lib/db-utils';

// PUT /api/borrow/renew - Renew a borrowed book
export async function PUT(request: Request) {
  try {
    await dbConnect();
    
    const body = await request.json();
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
    
    // Check if user has outstanding fines
    const user = await User.findById(userId);
    if (user && user.fineAmount > 0) {
      return createErrorResponse(
        `Cannot renew books with outstanding fine of $${user.fineAmount}`,
        400
      );
    }
    
    // Check renewal limit
    if (borrowRecord.renewalCount >= 3) {
      return createErrorResponse('Maximum renewals (3) reached for this book', 400);
    }
    
    // Renew the book
    await borrowRecord.renew();
    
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
    
    return createApiResponse(populatedRecord, 'Book renewed successfully');
    
  } catch (error) {
    console.error('Error renewing book:', error);
    return handleDatabaseError(error);
  }
}