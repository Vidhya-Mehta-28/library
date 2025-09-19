import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Book from '@/models/Book';
import User from '@/models/User';
import BorrowRecord from '@/models/BorrowRecord';
import { 
  createApiResponse, 
  createErrorResponse, 
  handleDatabaseError 
} from '@/lib/db-utils';

// GET /api/search - Advanced search across all entities
export async function GET(request: Request) {
  try {
    await dbConnect();
    
    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q');
    const type = searchParams.get('type') || 'all'; // books, users, borrowings, all
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    
    if (!query || query.trim().length < 2) {
      return createErrorResponse('Search query must be at least 2 characters long', 400);
    }
    
    const searchQuery = query.trim();
    const skip = (page - 1) * limit;
    
    let results: any = {};
    
    switch (type) {
      case 'books':
        results = await searchBooks(searchQuery, skip, limit);
        break;
      
      case 'users':
        results = await searchUsers(searchQuery, skip, limit);
        break;
      
      case 'borrowings':
        results = await searchBorrowings(searchQuery, skip, limit);
        break;
      
      case 'all':
      default:
        results = await searchAll(searchQuery, skip, limit);
        break;
    }
    
    return createApiResponse({
      query: searchQuery,
      type,
      ...results,
      pagination: {
        page,
        limit
      }
    }, 'Search completed successfully');
    
  } catch (error) {
    console.error('Error performing search:', error);
    return handleDatabaseError(error);
  }
}

// Search books
async function searchBooks(query: string, skip: number, limit: number) {
  const searchRegex = new RegExp(query, 'i');
  
  const books = await Book.find({
    $or: [
      { title: searchRegex },
      { author: searchRegex },
      { isbn: searchRegex },
      { genre: searchRegex },
      { description: searchRegex }
    ]
  })
  .sort({ title: 1 })
  .skip(skip)
  .limit(limit)
  .lean();
  
  const total = await Book.countDocuments({
    $or: [
      { title: searchRegex },
      { author: searchRegex },
      { isbn: searchRegex },
      { genre: searchRegex },
      { description: searchRegex }
    ]
  });
  
  return {
    books,
    total,
    totalPages: Math.ceil(total / limit)
  };
}

// Search users
async function searchUsers(query: string, skip: number, limit: number) {
  const searchRegex = new RegExp(query, 'i');
  
  const users = await User.find({
    $or: [
      { name: searchRegex },
      { email: searchRegex },
      { phone: searchRegex },
      { 'address.city': searchRegex },
      { 'address.state': searchRegex }
    ]
  })
  .select('-password') // Exclude password field
  .sort({ name: 1 })
  .skip(skip)
  .limit(limit)
  .populate('booksBorrowed', 'title author')
  .lean();
  
  const total = await User.countDocuments({
    $or: [
      { name: searchRegex },
      { email: searchRegex },
      { phone: searchRegex },
      { 'address.city': searchRegex },
      { 'address.state': searchRegex }
    ]
  });
  
  return {
    users,
    total,
    totalPages: Math.ceil(total / limit)
  };
}

// Search borrowing records
async function searchBorrowings(query: string, skip: number, limit: number) {
  // First, find books and users that match the query
  const searchRegex = new RegExp(query, 'i');
  
  const matchingBooks = await Book.find({
    $or: [
      { title: searchRegex },
      { author: searchRegex },
      { isbn: searchRegex }
    ]
  }).select('_id');
  
  const matchingUsers = await User.find({
    $or: [
      { name: searchRegex },
      { email: searchRegex }
    ]
  }).select('_id');
  
  const bookIds = matchingBooks.map(book => book._id);
  const userIds = matchingUsers.map(user => user._id);
  
  const borrowings = await BorrowRecord.find({
    $or: [
      { bookId: { $in: bookIds } },
      { userId: { $in: userIds } },
      { status: searchRegex },
      { notes: searchRegex }
    ]
  })
  .populate('userId', 'name email')
  .populate('bookId', 'title author isbn')
  .populate('librarianId', 'name')
  .sort({ borrowDate: -1 })
  .skip(skip)
  .limit(limit)
  .lean();
  
  const total = await BorrowRecord.countDocuments({
    $or: [
      { bookId: { $in: bookIds } },
      { userId: { $in: userIds } },
      { status: searchRegex },
      { notes: searchRegex }
    ]
  });
  
  return {
    borrowings,
    total,
    totalPages: Math.ceil(total / limit)
  };
}

// Search all entities
async function searchAll(query: string, skip: number, limit: number) {
  const limitPerType = Math.ceil(limit / 3); // Distribute limit across 3 types
  
  const [booksResult, usersResult, borrowingsResult] = await Promise.all([
    searchBooks(query, 0, limitPerType),
    searchUsers(query, 0, limitPerType),
    searchBorrowings(query, 0, limitPerType)
  ]);
  
  return {
    books: booksResult.books,
    users: usersResult.users,
    borrowings: borrowingsResult.borrowings,
    totals: {
      books: booksResult.total,
      users: usersResult.total,
      borrowings: borrowingsResult.total,
      overall: booksResult.total + usersResult.total + borrowingsResult.total
    }
  };
}

// POST /api/search/advanced - Advanced search with complex filters
export async function POST(request: Request) {
  try {
    await dbConnect();
    
    const body = await request.json();
    const {
      books: bookFilters,
      users: userFilters,
      borrowings: borrowingFilters,
      dateRange,
      page = 1,
      limit = 20
    } = body;
    
    const skip = (page - 1) * limit;
    let results: any = {};
    
    // Advanced book search
    if (bookFilters) {
      const bookQuery = buildAdvancedBookQuery(bookFilters);
      const books = await Book.find(bookQuery)
        .sort({ title: 1 })
        .skip(skip)
        .limit(limit)
        .lean();
      
      const bookTotal = await Book.countDocuments(bookQuery);
      results.books = { data: books, total: bookTotal };
    }
    
    // Advanced user search
    if (userFilters) {
      const userQuery = buildAdvancedUserQuery(userFilters);
      const users = await User.find(userQuery)
        .select('-password')
        .sort({ name: 1 })
        .skip(skip)
        .limit(limit)
        .populate('booksBorrowed', 'title author')
        .lean();
      
      const userTotal = await User.countDocuments(userQuery);
      results.users = { data: users, total: userTotal };
    }
    
    // Advanced borrowing search
    if (borrowingFilters) {
      const borrowingQuery = buildAdvancedBorrowingQuery(borrowingFilters, dateRange);
      const borrowings = await BorrowRecord.find(borrowingQuery)
        .populate('userId', 'name email')
        .populate('bookId', 'title author isbn')
        .populate('librarianId', 'name')
        .sort({ borrowDate: -1 })
        .skip(skip)
        .limit(limit)
        .lean();
      
      const borrowingTotal = await BorrowRecord.countDocuments(borrowingQuery);
      results.borrowings = { data: borrowings, total: borrowingTotal };
    }
    
    return createApiResponse({
      results,
      pagination: { page, limit }
    }, 'Advanced search completed successfully');
    
  } catch (error) {
    console.error('Error performing advanced search:', error);
    return handleDatabaseError(error);
  }
}

// Build advanced book query
function buildAdvancedBookQuery(filters: any) {
  const query: any = {};
  
  if (filters.title) query.title = new RegExp(filters.title, 'i');
  if (filters.author) query.author = new RegExp(filters.author, 'i');
  if (filters.isbn) query.isbn = new RegExp(filters.isbn, 'i');
  if (filters.genre) query.genre = filters.genre;
  if (filters.publishedYear) {
    if (filters.publishedYear.from || filters.publishedYear.to) {
      query.publishedYear = {};
      if (filters.publishedYear.from) query.publishedYear.$gte = filters.publishedYear.from;
      if (filters.publishedYear.to) query.publishedYear.$lte = filters.publishedYear.to;
    } else {
      query.publishedYear = filters.publishedYear;
    }
  }
  if (filters.available !== undefined) {
    query.availableCopies = filters.available ? { $gt: 0 } : 0;
  }
  if (filters.totalCopies) {
    query.totalCopies = { $gte: filters.totalCopies };
  }
  
  return query;
}

// Build advanced user query
function buildAdvancedUserQuery(filters: any) {
  const query: any = {};
  
  if (filters.name) query.name = new RegExp(filters.name, 'i');
  if (filters.email) query.email = new RegExp(filters.email, 'i');
  if (filters.role) query.role = filters.role;
  if (filters.membershipStatus) query.membershipStatus = filters.membershipStatus;
  if (filters.phone) query.phone = new RegExp(filters.phone, 'i');
  if (filters.city) query['address.city'] = new RegExp(filters.city, 'i');
  if (filters.state) query['address.state'] = new RegExp(filters.state, 'i');
  if (filters.hasFines) query.fineAmount = { $gt: 0 };
  if (filters.hasBooks) query.booksBorrowed = { $not: { $size: 0 } };
  
  return query;
}

// Build advanced borrowing query
function buildAdvancedBorrowingQuery(filters: any, dateRange?: any) {
  const query: any = {};
  
  if (filters.status) query.status = filters.status;
  if (filters.userId) query.userId = filters.userId;
  if (filters.bookId) query.bookId = filters.bookId;
  if (filters.librarianId) query.librarianId = filters.librarianId;
  if (filters.overdue) query.dueDate = { $lt: new Date() };
  if (filters.returned !== undefined) {
    query.returnDate = filters.returned ? { $ne: null } : null;
  }
  
  if (dateRange) {
    if (dateRange.borrowDate) {
      query.borrowDate = {};
      if (dateRange.borrowDate.from) query.borrowDate.$gte = new Date(dateRange.borrowDate.from);
      if (dateRange.borrowDate.to) query.borrowDate.$lte = new Date(dateRange.borrowDate.to);
    }
    if (dateRange.dueDate) {
      query.dueDate = {};
      if (dateRange.dueDate.from) query.dueDate.$gte = new Date(dateRange.dueDate.from);
      if (dateRange.dueDate.to) query.dueDate.$lte = new Date(dateRange.dueDate.to);
    }
    if (dateRange.returnDate) {
      query.returnDate = {};
      if (dateRange.returnDate.from) query.returnDate.$gte = new Date(dateRange.returnDate.from);
      if (dateRange.returnDate.to) query.returnDate.$lte = new Date(dateRange.returnDate.to);
    }
  }
  
  return query;
}