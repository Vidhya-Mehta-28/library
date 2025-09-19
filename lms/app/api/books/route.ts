import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Book from '@/models/Book';
import { 
  createApiResponse, 
  createErrorResponse, 
  handleDatabaseError, 
  buildQuery,
  isValidObjectId 
} from '@/lib/db-utils';
import { IBookInput } from '@/types';

// GET /api/books - Get all books
export async function GET(request: Request) {
  try {
    await dbConnect();
    
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search');
    const genre = searchParams.get('genre');
    const available = searchParams.get('available');
    const author = searchParams.get('author');
    const publishedYear = searchParams.get('publishedYear');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    
    // Build query using utility function
    const filters = {
      search,
      genre,
      available,
      author,
      publishedYear
    };
    
    const query = buildQuery(filters);
    
    // Execute query with pagination
    const skip = (page - 1) * limit;
    const books = await Book.find(query)
      .sort({ title: 1 })
      .skip(skip)
      .limit(limit)
      .lean();
    
    // Get total count for pagination
    const total = await Book.countDocuments(query);
    const totalPages = Math.ceil(total / limit);

    const response = {
      data: books,
      pagination: {
        page,
        limit,
        total,
        totalPages
      }
    };

    return createApiResponse(response, 'Books retrieved successfully', 200);
    
  } catch (error) {
    console.error('Error fetching books:', error);
    return handleDatabaseError(error);
  }
}

// POST /api/books - Create a new book
export async function POST(request: Request) {
  try {
    await dbConnect();
    
    const body: IBookInput = await request.json();
    
    // Validate required fields
    const requiredFields = ['title', 'author', 'genre', 'totalCopies'];
    const validationErrors = [];
    
    for (const field of requiredFields) {
      if (!body[field] || (typeof body[field] === 'string' && body[field].trim() === '')) {
        validationErrors.push(`${field.charAt(0).toUpperCase() + field.slice(1)} is required`);
      }
    }
    
    if (validationErrors.length > 0) {
      return createErrorResponse('Validation failed', 400, validationErrors);
    }
    
    // Check if book with same ISBN already exists
    if (body.isbn) {
      const existingBook = await Book.findOne({ isbn: body.isbn });
      if (existingBook) {
        return createErrorResponse('Book with this ISBN already exists', 409);
      }
    }
    
    // Set available copies equal to total copies for new books
    body.availableCopies = body.totalCopies;
    
    const newBook = await Book.create(body);
    
    return createApiResponse(newBook, 'Book created successfully', 201);
    
  } catch (error) {
    console.error('Error creating book:', error);
    return handleDatabaseError(error);
  }
}

// PUT /api/books/[id] - Update a book
export async function PUT(request: Request) {
  try {
    await dbConnect();
    
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    
    if (!id) {
      return createErrorResponse('Book ID is required', 400);
    }
    
    if (!isValidObjectId(id)) {
      return createErrorResponse('Invalid book ID format', 400);
    }
    
    const body: Partial<IBookInput> = await request.json();
    
    // Check if book exists
    const existingBook = await Book.findById(id);
    if (!existingBook) {
      return createErrorResponse('Book not found', 404);
    }
    
    // Check if ISBN is being changed and if it conflicts with existing book
    if (body.isbn && body.isbn !== existingBook.isbn) {
      const bookWithSameISBN = await Book.findOne({ isbn: body.isbn });
      if (bookWithSameISBN) {
        return createErrorResponse('Book with this ISBN already exists', 409);
      }
    }
    
    // Ensure available copies don't exceed total copies
    if (body.totalCopies && body.totalCopies < existingBook.borrowedCopies) {
      return createErrorResponse(
        `Cannot reduce total copies below ${existingBook.borrowedCopies} (currently borrowed)`,
        400
      );
    }
    
    // Update the book
    const updatedBook = await Book.findByIdAndUpdate(
      id,
      { ...body },
      { new: true, runValidators: true }
    );
    
    return createApiResponse(updatedBook, 'Book updated successfully');
    
  } catch (error) {
    console.error('Error updating book:', error);
    return handleDatabaseError(error);
  }
}

// DELETE /api/books/[id] - Delete a book
export async function DELETE(request: Request) {
  try {
    await dbConnect();
    
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    
    if (!id) {
      return createErrorResponse('Book ID is required', 400);
    }
    
    if (!isValidObjectId(id)) {
      return createErrorResponse('Invalid book ID format', 400);
    }
    
    // Check if book exists
    const book = await Book.findById(id);
    if (!book) {
      return createErrorResponse('Book not found', 404);
    }
    
    // Check if book has borrowed copies
    if (book.borrowedCopies > 0) {
      return createErrorResponse(
        `Cannot delete book with ${book.borrowedCopies} borrowed copies`,
        400
      );
    }
    
    await Book.findByIdAndDelete(id);
    
    return createApiResponse(null, 'Book deleted successfully');
    
  } catch (error) {
    console.error('Error deleting book:', error);
    return handleDatabaseError(error);
  }
}