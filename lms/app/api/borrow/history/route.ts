import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import BorrowRecord from '@/models/BorrowRecord';
import {
  createApiResponse,
  createErrorResponse,
  handleDatabaseError
} from '@/lib/db-utils';
import { verifyToken } from '@/lib/auth-middleware';

// GET /api/borrow/history - Get current user's borrow history
export async function GET(request: Request) {
  try {
    await dbConnect();

    // Verify token and get user ID
    const authHeader = request.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return createErrorResponse('Authorization token required', 401);
    }

    const token = authHeader.substring(7);
    const decoded = verifyToken(token);
    if (!decoded || !decoded.userId) {
      return createErrorResponse('Invalid token', 401);
    }

    // Get borrow records for the user
    const borrowRecords = await BorrowRecord.find({ userId: decoded.userId })
      .populate('bookId', 'title author isbn genre publishedYear coverImage location')
      .populate('userId', 'name email')
      .sort({ borrowDate: -1 }); // Most recent first

    // Transform the data to include comprehensive information
    const recordsWithStatus = borrowRecords.map(record => {
      let status: 'active' | 'returned' | 'overdue' = 'active';

      if (record.returnDate) {
        status = 'returned';
      } else if (new Date(record.dueDate) < new Date()) {
        status = 'overdue';
      }

      // Calculate additional information
      const daysOverdue = record.daysOverdue || 0;
      const daysUntilDue = record.daysUntilDue || 0;
      const isOverdue = record.isOverdue || false;

      return {
        _id: record._id,
        user: {
          _id: record.userId._id,
          name: record.userId.name,
          email: record.userId.email
        },
        book: {
          _id: record.bookId._id,
          title: record.bookId.title,
          author: record.bookId.author,
          isbn: record.bookId.isbn,
          genre: record.bookId.genre,
          publishedYear: record.bookId.publishedYear,
          coverImage: record.bookId.coverImage,
          location: record.bookId.location
        },
        borrowDate: record.borrowDate,
        dueDate: record.dueDate,
        returnDate: record.returnDate,
        status,
        fineAmount: record.fineAmount || 0,
        renewalCount: record.renewalCount || 0,
        notes: record.notes || '',
        daysOverdue,
        daysUntilDue,
        isOverdue,
        librarianId: record.librarianId,
        createdAt: record.createdAt,
        updatedAt: record.updatedAt
      };
    });

    return createApiResponse(recordsWithStatus, 'Borrow history retrieved successfully');

  } catch (error) {
    console.error('Error fetching borrow history:', error);
    return handleDatabaseError(error);
  }
}