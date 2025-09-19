import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Book from '@/models/Book';
import {
  createApiResponse,
  createErrorResponse,
  handleDatabaseError
} from '@/lib/db-utils';

// GET /api/books/search - Advanced book search with filters
export async function GET(request: Request) {
  try {
    await dbConnect();

    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q') || '';
    const genre = searchParams.get('genre') || '';
    const author = searchParams.get('author') || '';
    const availability = searchParams.get('availability') || '';
    const year = searchParams.get('year') || '';
    const sortBy = searchParams.get('sort') || 'title';
    const sortOrder = searchParams.get('order') || 'asc';
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');

    // Build MongoDB query
    const mongoQuery: any = {};

    // Text search
    if (query) {
      mongoQuery.$or = [
        { title: { $regex: query, $options: 'i' } },
        { author: { $regex: query, $options: 'i' } },
        { isbn: { $regex: query, $options: 'i' } },
        { description: { $regex: query, $options: 'i' } }
      ];
    }

    // Genre filter
    if (genre) {
      mongoQuery.genre = { $regex: genre, $options: 'i' };
    }

    // Author filter
    if (author) {
      mongoQuery.author = { $regex: author, $options: 'i' };
    }

    // Availability filter
    if (availability) {
      switch (availability) {
        case 'available':
          mongoQuery.availableCopies = { $gt: 0 };
          break;
        case 'borrowed':
          mongoQuery.availableCopies = { $lt: '$totalCopies' };
          break;
        case 'low-stock':
          mongoQuery.$expr = {
            $lte: ['$availableCopies', 2]
          };
          break;
      }
    }

    // Year filter
    if (year) {
      const yearNum = parseInt(year);
      if (!isNaN(yearNum)) {
        mongoQuery.publishedYear = yearNum;
      }
    }

    // Build sort object
    const sortOptions: any = {};
    sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;

    // Get total count for pagination
    const total = await Book.countDocuments(mongoQuery);
    const totalPages = Math.ceil(total / limit);
    const skip = (page - 1) * limit;

    // Execute query with pagination
    const books = await Book.find(mongoQuery)
      .sort(sortOptions)
      .skip(skip)
      .limit(limit);

    const response = {
      data: books,
      pagination: {
        page,
        limit,
        total,
        totalPages
      }
    };

    return createApiResponse(response, `Found ${total} books`);

  } catch (error) {
    console.error('Error searching books:', error);
    return handleDatabaseError(error);
  }
}