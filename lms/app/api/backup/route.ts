import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Book from '@/models/Book';
import User from '@/models/User';
import BorrowRecord from '@/models/BorrowRecord';
import AuditLog from '@/models/AuditLog';
import { 
  createApiResponse, 
  createErrorResponse, 
  handleDatabaseError 
} from '@/lib/db-utils';
import { writeFile, readFile, mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';

const BACKUP_DIR = path.join(process.cwd(), 'backups');

// GET /api/backup - Create and download backup
export async function GET(request: Request) {
  try {
    await dbConnect();
    
    const { searchParams } = new URL(request.url);
    const format = searchParams.get('format') || 'json'; // json or csv
    const includeAuditLogs = searchParams.get('includeAuditLogs') === 'true';
    
    // Ensure backup directory exists
    if (!existsSync(BACKUP_DIR)) {
      await mkdir(BACKUP_DIR, { recursive: true });
    }
    
    // Get all data
    const [books, users, borrowRecords, auditLogs] = await Promise.all([
      Book.find({}).lean(),
      User.find({}).select('-password').lean(), // Exclude passwords
      BorrowRecord.find({})
        .populate('userId', 'name email')
        .populate('bookId', 'title author isbn')
        .populate('librarianId', 'name')
        .lean(),
      includeAuditLogs ? AuditLog.find({}).populate('userId', 'name email').lean() : []
    ]);
    
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupData = {
      metadata: {
        createdAt: new Date().toISOString(),
        version: '1.0',
        totalRecords: {
          books: books.length,
          users: users.length,
          borrowRecords: borrowRecords.length,
          auditLogs: auditLogs.length
        }
      },
      data: {
        books,
        users,
        borrowRecords,
        ...(includeAuditLogs && { auditLogs })
      }
    };
    
    if (format === 'json') {
      const filename = `lms-backup-${timestamp}.json`;
      const filepath = path.join(BACKUP_DIR, filename);
      
      await writeFile(filepath, JSON.stringify(backupData, null, 2));
      
      return createApiResponse({
        filename,
        filepath,
        size: JSON.stringify(backupData).length,
        records: backupData.metadata.totalRecords
      }, 'Backup created successfully');
    } else {
      // CSV format - create separate files for each collection
      const csvFiles = [];
      
      // Books CSV
      const booksCSV = convertToCSV(books, [
        'title', 'author', 'isbn', 'publishedYear', 'genre', 
        'totalCopies', 'availableCopies', 'description', 'location'
      ]);
      const booksFilename = `books-${timestamp}.csv`;
      await writeFile(path.join(BACKUP_DIR, booksFilename), booksCSV);
      csvFiles.push(booksFilename);
      
      // Users CSV
      const usersCSV = convertToCSV(users, [
        'name', 'email', 'role', 'membershipDate', 'phone', 
        'membershipStatus', 'maxBooksAllowed', 'fineAmount'
      ]);
      const usersFilename = `users-${timestamp}.csv`;
      await writeFile(path.join(BACKUP_DIR, usersFilename), usersCSV);
      csvFiles.push(usersFilename);
      
      // Borrow Records CSV
      const borrowRecordsFlat = borrowRecords.map(record => ({
        ...record,
        userName: record.userId?.name || '',
        userEmail: record.userId?.email || '',
        bookTitle: record.bookId?.title || '',
        bookAuthor: record.bookId?.author || '',
        librarianName: record.librarianId?.name || ''
      }));
      
      const borrowRecordsCSV = convertToCSV(borrowRecordsFlat, [
        'userName', 'userEmail', 'bookTitle', 'bookAuthor', 
        'borrowDate', 'dueDate', 'returnDate', 'status', 
        'fineAmount', 'renewalCount', 'librarianName'
      ]);
      const borrowRecordsFilename = `borrow-records-${timestamp}.csv`;
      await writeFile(path.join(BACKUP_DIR, borrowRecordsFilename), borrowRecordsCSV);
      csvFiles.push(borrowRecordsFilename);
      
      return createApiResponse({
        files: csvFiles,
        records: backupData.metadata.totalRecords
      }, 'CSV backup files created successfully');
    }
    
  } catch (error) {
    console.error('Error creating backup:', error);
    return handleDatabaseError(error);
  }
}

// POST /api/backup/restore - Restore from backup
export async function POST(request: Request) {
  try {
    await dbConnect();
    
    const body = await request.json();
    const { backupData, options = {} } = body;
    
    if (!backupData || !backupData.data) {
      return createErrorResponse('Invalid backup data format', 400);
    }
    
    const { clearExisting = false, skipDuplicates = true } = options;
    const results = {
      books: { created: 0, updated: 0, skipped: 0, errors: 0 },
      users: { created: 0, updated: 0, skipped: 0, errors: 0 },
      borrowRecords: { created: 0, updated: 0, skipped: 0, errors: 0 }
    };
    
    // Clear existing data if requested
    if (clearExisting) {
      await Promise.all([
        BorrowRecord.deleteMany({}),
        Book.deleteMany({}),
        User.deleteMany({})
      ]);
    }
    
    // Restore books
    if (backupData.data.books) {
      for (const bookData of backupData.data.books) {
        try {
          const { _id, ...bookFields } = bookData;
          
          if (skipDuplicates) {
            const existing = await Book.findOne({ 
              $or: [
                { _id },
                { isbn: bookFields.isbn },
                { title: bookFields.title, author: bookFields.author }
              ]
            });
            
            if (existing) {
              results.books.skipped++;
              continue;
            }
          }
          
          await Book.create(bookFields);
          results.books.created++;
        } catch (error) {
          results.books.errors++;
          console.error('Error restoring book:', error);
        }
      }
    }
    
    // Restore users
    if (backupData.data.users) {
      for (const userData of backupData.data.users) {
        try {
          const { _id, ...userFields } = userData;
          
          if (skipDuplicates) {
            const existing = await User.findOne({ 
              $or: [
                { _id },
                { email: userFields.email }
              ]
            });
            
            if (existing) {
              results.users.skipped++;
              continue;
            }
          }
          
          await User.create(userFields);
          results.users.created++;
        } catch (error) {
          results.users.errors++;
          console.error('Error restoring user:', error);
        }
      }
    }
    
    // Restore borrow records
    if (backupData.data.borrowRecords) {
      for (const recordData of backupData.data.borrowRecords) {
        try {
          const { _id, userId, bookId, librarianId, ...recordFields } = recordData;
          
          // Find corresponding users and books by email/title if IDs don't match
          const user = await User.findOne({ 
            $or: [
              { _id: userId },
              { email: recordData.userId?.email }
            ]
          });
          
          const book = await Book.findOne({
            $or: [
              { _id: bookId },
              { title: recordData.bookId?.title, author: recordData.bookId?.author }
            ]
          });
          
          if (!user || !book) {
            results.borrowRecords.skipped++;
            continue;
          }
          
          const librarian = librarianId ? await User.findOne({ _id: librarianId }) : null;
          
          await BorrowRecord.create({
            ...recordFields,
            userId: user._id,
            bookId: book._id,
            librarianId: librarian?._id || null
          });
          
          results.borrowRecords.created++;
        } catch (error) {
          results.borrowRecords.errors++;
          console.error('Error restoring borrow record:', error);
        }
      }
    }
    
    return createApiResponse({
      results,
      summary: {
        totalCreated: results.books.created + results.users.created + results.borrowRecords.created,
        totalSkipped: results.books.skipped + results.users.skipped + results.borrowRecords.skipped,
        totalErrors: results.books.errors + results.users.errors + results.borrowRecords.errors
      }
    }, 'Backup restored successfully');
    
  } catch (error) {
    console.error('Error restoring backup:', error);
    return handleDatabaseError(error);
  }
}

// Helper function to convert data to CSV
function convertToCSV(data: any[], columns: string[]): string {
  if (!data.length) return '';
  
  const header = columns.join(',');
  const rows = data.map(item => {
    return columns.map(col => {
      const value = getNestedValue(item, col);
      // Escape commas and quotes in CSV
      if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
        return `"${value.replace(/"/g, '""')}"`;
      }
      return value || '';
    }).join(',');
  });
  
  return [header, ...rows].join('\n');
}

// Helper function to get nested object values
function getNestedValue(obj: any, path: string): any {
  return path.split('.').reduce((current, key) => current?.[key], obj);
}

// GET /api/backup/list - List available backups
export async function PUT(request: Request) {
  try {
    const { readdir, stat } = await import('fs/promises');
    
    if (!existsSync(BACKUP_DIR)) {
      return createApiResponse({ backups: [] }, 'No backups found');
    }
    
    const files = await readdir(BACKUP_DIR);
    const backupFiles = files.filter(file => 
      file.endsWith('.json') && file.startsWith('lms-backup-')
    );
    
    const backups = await Promise.all(
      backupFiles.map(async (filename) => {
        const filepath = path.join(BACKUP_DIR, filename);
        const stats = await stat(filepath);
        
        try {
          const content = await readFile(filepath, 'utf-8');
          const data = JSON.parse(content);
          
          return {
            filename,
            size: stats.size,
            createdAt: data.metadata?.createdAt || stats.birthtime,
            records: data.metadata?.totalRecords || {},
            version: data.metadata?.version || 'unknown'
          };
        } catch (error) {
          return {
            filename,
            size: stats.size,
            createdAt: stats.birthtime,
            error: 'Invalid backup file'
          };
        }
      })
    );
    
    // Sort by creation date (newest first)
    backups.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    
    return createApiResponse({ backups }, 'Backup list retrieved successfully');
    
  } catch (error) {
    console.error('Error listing backups:', error);
    return handleDatabaseError(error);
  }
}