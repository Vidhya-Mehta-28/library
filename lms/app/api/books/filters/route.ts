import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Book from '@/models/Book';
import {
  createApiResponse,
  createErrorResponse,
  handleDatabaseError
} from '@/lib/db-utils';

// GET /api/books/filters - Get unique genres and authors for filter options
export async function GET(request: Request) {
  try {
    await dbConnect();

    // Get unique genres
    const genres = await Book.distinct('genre');

    // Get unique authors
    const authors = await Book.distinct('author');

    const filters = {
      genres: genres.filter(Boolean).sort(),
      authors: authors.filter(Boolean).sort()
    };

    return createApiResponse(filters, 'Filter options retrieved successfully');

  } catch (error) {
    console.error('Error fetching filter options:', error);
    return handleDatabaseError(error);
  }
}