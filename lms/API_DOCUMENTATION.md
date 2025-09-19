# 📚 LMS API Documentation

This document provides comprehensive information about all the API endpoints in your Library Management System.

## 🔗 Base URL
```
http://localhost:3000/api
```

## 📖 Books API

### GET /api/books
Retrieve all books with optional filtering and pagination.

**Query Parameters:**
- `search` (optional): Text search across title, author, and genre
- `genre` (optional): Filter by specific genre
- `available` (optional): Filter by availability (`true`/`false`)
- `author` (optional): Filter by author name
- `publishedYear` (optional): Filter by publication year
- `page` (optional): Page number for pagination (default: 1)
- `limit` (optional): Items per page (default: 10)

**Example Request:**
```bash
GET /api/books?search=fiction&available=true&page=1&limit=5
```

**Response:**
```json
{
  "data": [
    {
      "_id": "64f1a2b3c4d5e6f7g8h9i0j1",
      "title": "The Great Gatsby",
      "author": "F. Scott Fitzgerald",
      "isbn": "978-0-7432-7356-5",
      "publishedYear": 1925,
      "genre": "Fiction",
      "totalCopies": 5,
      "availableCopies": 3,
      "description": "A story of the fabulously wealthy Jay Gatsby...",
      "location": "Fiction Section A",
      "createdAt": "2024-01-15T10:30:00.000Z",
      "updatedAt": "2024-01-15T10:30:00.000Z"
    }
  ],
  "message": "Books retrieved successfully"
}
```

### POST /api/books
Create a new book.

**Request Body:**
```json
{
  "title": "New Book Title",
  "author": "Author Name",
  "isbn": "978-0-123456-78-9",
  "publishedYear": 2024,
  "genre": "Science Fiction",
  "totalCopies": 3,
  "description": "Book description here",
  "location": "Science Fiction Section B"
}
```

**Required Fields:** `title`, `author`, `genre`, `totalCopies`

**Response:**
```json
{
  "data": {
    "_id": "64f1a2b3c4d5e6f7g8h9i0j1",
    "title": "New Book Title",
    "author": "Author Name",
    "isbn": "978-0-123456-78-9",
    "publishedYear": 2024,
    "genre": "Science Fiction",
    "totalCopies": 3,
    "availableCopies": 3,
    "description": "Book description here",
    "location": "Science Fiction Section B",
    "createdAt": "2024-01-15T10:30:00.000Z",
    "updatedAt": "2024-01-15T10:30:00.000Z"
  },
  "message": "Book created successfully"
}
```

### PUT /api/books?id={id}
Update an existing book.

**Request Body:** Same as POST, but all fields are optional.

**Response:**
```json
{
  "data": {
    "_id": "64f1a2b3c4d5e6f7g8h9i0j1",
    "title": "Updated Book Title",
    "author": "Author Name",
    "isbn": "978-0-123456-78-9",
    "publishedYear": 2024,
    "genre": "Science Fiction",
    "totalCopies": 5,
    "availableCopies": 3,
    "description": "Updated book description",
    "location": "Science Fiction Section B",
    "createdAt": "2024-01-15T10:30:00.000Z",
    "updatedAt": "2024-01-15T11:00:00.000Z"
  },
  "message": "Book updated successfully"
}
```

### DELETE /api/books?id={id}
Delete a book (only if no copies are borrowed).

**Response:**
```json
{
  "message": "Book deleted successfully"
}
```

## 👥 Users API

### GET /api/users
Retrieve all users with optional filtering and pagination.

**Query Parameters:**
- `search` (optional): Text search across name and email
- `role` (optional): Filter by role (`member`, `librarian`, `admin`)
- `status` (optional): Filter by membership status (`active`, `suspended`, `expired`)
- `email` (optional): Filter by email address
- `page` (optional): Page number for pagination (default: 1)
- `limit` (optional): Items per page (default: 10)

**Example Request:**
```bash
GET /api/users?role=member&status=active&page=1&limit=5
```

**Response:**
```json
{
  "data": [
    {
      "_id": "64f1a2b3c4d5e6f7g8h9i0j1",
      "name": "John Doe",
      "email": "john@example.com",
      "role": "member",
      "membershipDate": "2024-01-15T00:00:00.000Z",
      "booksBorrowed": [
        {
          "_id": "64f1a2b3c4d5e6f7g8h9i0j2",
          "title": "The Great Gatsby",
          "author": "F. Scott Fitzgerald"
        }
      ],
      "phone": "+1-555-0123",
      "address": {
        "street": "123 Main St",
        "city": "Anytown",
        "state": "CA",
        "zipCode": "90210"
      },
      "membershipStatus": "active",
      "maxBooksAllowed": 5,
      "fineAmount": 0,
      "createdAt": "2024-01-15T10:30:00.000Z",
      "updatedAt": "2024-01-15T10:30:00.000Z"
    }
  ],
  "message": "Users retrieved successfully"
}
```

### POST /api/users
Create a new user.

**Request Body:**
```json
{
  "name": "Jane Smith",
  "email": "jane@example.com",
  "role": "member",
  "phone": "+1-555-0456",
  "address": {
    "street": "456 Oak Ave",
    "city": "Somewhere",
    "state": "NY",
    "zipCode": "10001"
  },
  "maxBooksAllowed": 5
}
```

**Required Fields:** `name`, `email`, `role`

**Response:**
```json
{
  "data": {
    "_id": "64f1a2b3c4d5e6f7g8h9i0j1",
    "name": "Jane Smith",
    "email": "jane@example.com",
    "role": "member",
    "membershipDate": "2024-01-15T10:30:00.000Z",
    "booksBorrowed": [],
    "phone": "+1-555-0456",
    "address": {
      "street": "456 Oak Ave",
      "city": "Somewhere",
      "state": "NY",
      "zipCode": "10001"
    },
    "membershipStatus": "active",
    "maxBooksAllowed": 5,
    "fineAmount": 0,
    "createdAt": "2024-01-15T10:30:00.000Z",
    "updatedAt": "2024-01-15T10:30:00.000Z"
  },
  "message": "User created successfully"
}
```

### PUT /api/users?id={id}
Update an existing user.

**Request Body:** Same as POST, but all fields are optional.

**Response:**
```json
{
  "data": {
    "_id": "64f1a2b3c4d5e6f7g8h9i0j1",
    "name": "Jane Smith",
    "email": "jane@example.com",
    "role": "librarian",
    "membershipDate": "2024-01-15T00:00:00.000Z",
    "booksBorrowed": [],
    "phone": "+1-555-0456",
    "address": {
      "street": "456 Oak Ave",
      "city": "Somewhere",
      "state": "NY",
      "zipCode": "10001"
    },
    "membershipStatus": "active",
    "maxBooksAllowed": 8,
    "fineAmount": 0,
    "createdAt": "2024-01-15T10:30:00.000Z",
    "updatedAt": "2024-01-15T11:00:00.000Z"
  },
  "message": "User updated successfully"
}
```

### DELETE /api/users?id={id}
Delete a user (only if no books are borrowed and no outstanding fines).

**Response:**
```json
{
  "message": "User deleted successfully"
}
```

## 📚 Borrow API

### GET /api/borrow
Retrieve all borrowing records with optional filtering and pagination.

**Query Parameters:**
- `userId` (optional): Filter by user ID
- `bookId` (optional): Filter by book ID
- `status` (optional): Filter by status (`borrowed`, `returned`, `overdue`, `lost`)
- `type` (optional): Special filter types (`overdue`, `due-soon`)
- `page` (optional): Page number for pagination (default: 1)
- `limit` (optional): Items per page (default: 10)

**Example Requests:**
```bash
# Get all overdue books
GET /api/borrow?type=overdue

# Get books due soon (within 3 days)
GET /api/borrow?type=due-soon

# Get borrowings for specific user
GET /api/borrow?userId=64f1a2b3c4d5e6f7g8h9i0j1

# Get borrowings for specific book
GET /api/borrow?bookId=64f1a2b3c4d5e6f7g8h9i0j2
```

**Response:**
```json
{
  "data": [
    {
      "_id": "64f1a2b3c4d5e6f7g8h9i0j1",
      "userId": {
        "_id": "64f1a2b3c4d5e6f7g8h9i0j1",
        "name": "John Doe",
        "email": "john@example.com",
        "role": "member"
      },
      "bookId": {
        "_id": "64f1a2b3c4d5e6f7g8h9i0j2",
        "title": "The Great Gatsby",
        "author": "F. Scott Fitzgerald",
        "isbn": "978-0-7432-7356-5"
      },
      "borrowDate": "2024-01-15T00:00:00.000Z",
      "dueDate": "2024-01-29T00:00:00.000Z",
      "returnDate": null,
      "status": "borrowed",
      "fineAmount": 0,
      "notes": null,
      "librarianId": {
        "_id": "64f1a2b3c4d5e6f7g8h9i0j3",
        "name": "Librarian User"
      },
      "renewalCount": 0,
      "createdAt": "2024-01-15T10:30:00.000Z",
      "updatedAt": "2024-01-15T10:30:00.000Z"
    }
  ],
  "message": "Borrow records retrieved successfully"
}
```

### POST /api/borrow
Borrow a book.

**Request Body:**
```json
{
  "userId": "64f1a2b3c4d5e6f7g8h9i0j1",
  "bookId": "64f1a2b3c4d5e6f7g8h9i0j2",
  "librarianId": "64f1a2b3c4d5e6f7g8h9i0j3",
  "notes": "Optional notes about the borrowing"
}
```

**Required Fields:** `userId`, `bookId`

**Response:**
```json
{
  "data": {
    "_id": "64f1a2b3c4d5e6f7g8h9i0j1",
    "userId": {
      "_id": "64f1a2b3c4d5e6f7g8h9i0j1",
      "name": "John Doe",
      "email": "john@example.com",
      "role": "member"
    },
    "bookId": {
      "_id": "64f1a2b3c4d5e6f7g8h9i0j2",
      "title": "The Great Gatsby",
      "author": "F. Scott Fitzgerald",
      "isbn": "978-0-7432-7356-5"
    },
    "borrowDate": "2024-01-15T10:30:00.000Z",
    "dueDate": "2024-01-29T10:30:00.000Z",
    "returnDate": null,
    "status": "borrowed",
    "fineAmount": 0,
    "notes": "Optional notes about the borrowing",
    "librarianId": {
      "_id": "64f1a2b3c4d5e6f7g8h9i0j3",
      "name": "Librarian User"
    },
    "renewalCount": 0,
    "createdAt": "2024-01-15T10:30:00.000Z",
    "updatedAt": "2024-01-15T10:30:00.000Z"
  },
  "message": "Book borrowed successfully"
}
```

### PUT /api/borrow
Return a book.

**Request Body:**
```json
{
  "userId": "64f1a2b3c4d5e6f7g8h9i0j1",
  "bookId": "64f1a2b3c4d5e6f7g8h9i0j2",
  "librarianId": "64f1a2b3c4d5e6f7g8h9i0j3"
}
```

**Required Fields:** `userId`, `bookId`

**Response:**
```json
{
  "data": {
    "_id": "64f1a2b3c4d5e6f7g8h9i0j1",
    "userId": {
      "_id": "64f1a2b3c4d5e6f7g8h9i0j1",
      "name": "John Doe",
      "email": "john@example.com",
      "role": "member"
    },
    "bookId": {
      "_id": "64f1a2b3c4d5e6f7g8h9i0j2",
      "title": "The Great Gatsby",
      "author": "F. Scott Fitzgerald",
      "isbn": "978-0-7432-7356-5"
    },
    "borrowDate": "2024-01-15T00:00:00.000Z",
    "dueDate": "2024-01-29T00:00:00.000Z",
    "returnDate": "2024-01-20T10:30:00.000Z",
    "status": "returned",
    "fineAmount": 0,
    "notes": null,
    "librarianId": {
      "_id": "64f1a2b3c4d5e6f7g8h9i0j3",
      "name": "Librarian User"
    },
    "renewalCount": 0,
    "createdAt": "2024-01-15T10:30:00.000Z",
    "updatedAt": "2024-01-20T10:30:00.000Z"
  },
  "message": "Book returned successfully"
}
```

## 🚨 Error Responses

All API endpoints return consistent error responses:

**Validation Error (400):**
```json
{
  "error": "Validation failed",
  "details": [
    "Title is required",
    "Author is required"
  ]
}
```

**Not Found Error (404):**
```json
{
  "error": "Book not found"
}
```

**Conflict Error (409):**
```json
{
  "error": "Book with this ISBN already exists"
}
```

**Server Error (500):**
```json
{
  "error": "Database operation failed"
}
```

## 🔧 Business Rules

### Books
- Cannot delete books with borrowed copies
- Available copies cannot exceed total copies
- ISBN must be unique (if provided)

### Users
- Cannot delete users with borrowed books
- Cannot delete users with outstanding fines
- Email must be unique
- Maximum books allowed varies by role

### Borrowing
- Users cannot borrow more books than their limit
- Users with outstanding fines cannot borrow books
- Users cannot borrow the same book twice
- Books are automatically marked as overdue when past due date
- Fines are calculated at $0.50 per day overdue

## 📊 Pagination

All list endpoints support pagination with the following response structure:

```json
{
  "data": [...],
  "message": "Items retrieved successfully",
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 45,
    "totalPages": 5
  }
}
```

## 🔍 Search and Filtering

- **Text Search:** Uses MongoDB text search across relevant fields
- **Exact Matching:** For fields like genre, role, status
- **Range Queries:** For dates and numeric values
- **Combined Filters:** Multiple filters can be applied simultaneously

## 🚀 Getting Started

1. **Test Connection:** `npm run test-db`
2. **Setup Database:** `npm run setup`
3. **Seed Data:** `npm run seed`
4. **Start Application:** `npm run dev`

## 🔐 Authentication API

### POST /api/auth/login
User authentication endpoint.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "data": {
    "user": {
      "_id": "64f1a2b3c4d5e6f7g8h9i0j1",
      "name": "John Doe",
      "email": "user@example.com",
      "role": "member"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "expiresIn": "24h"
  },
  "message": "Login successful"
}
```

## 🔄 Book Renewal API

### PUT /api/borrow/renew
Renew a borrowed book.

**Request Body:**
```json
{
  "userId": "64f1a2b3c4d5e6f7g8h9i0j1",
  "bookId": "64f1a2b3c4d5e6f7g8h9i0j2",
  "librarianId": "64f1a2b3c4d5e6f7g8h9i0j3"
}
```

### PUT /api/borrow/return
Return a borrowed book (dedicated endpoint).

**Request Body:**
```json
{
  "userId": "64f1a2b3c4d5e6f7g8h9i0j1",
  "bookId": "64f1a2b3c4d5e6f7g8h9i0j2",
  "librarianId": "64f1a2b3c4d5e6f7g8h9i0j3"
}
```

## 💰 Fines Management API

### GET /api/fines
Get all users with outstanding fines.

**Query Parameters:**
- `userId` (optional): Filter by specific user
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10)

### POST /api/fines
Add fine to a user.

**Request Body:**
```json
{
  "userId": "64f1a2b3c4d5e6f7g8h9i0j1",
  "amount": 5.50,
  "reason": "Late return penalty"
}
```

### PUT /api/fines/pay
Process fine payment.

**Request Body:**
```json
{
  "userId": "64f1a2b3c4d5e6f7g8h9i0j1",
  "amount": 5.50,
  "paymentMethod": "cash",
  "librarianId": "64f1a2b3c4d5e6f7g8h9i0j3"
}
```

## 📊 Reports and Analytics API

### GET /api/reports
Generate comprehensive library reports.

**Query Parameters:**
- `type`: Report type (`overview`, `books`, `users`, `borrowing`, `fines`, `popular`)
- `startDate` (optional): Start date for date-filtered reports
- `endDate` (optional): End date for date-filtered reports

**Example Requests:**
```bash
# Overview report
GET /api/reports?type=overview

# Books report with date range
GET /api/reports?type=books&startDate=2024-01-01&endDate=2024-12-31

# Popular books report
GET /api/reports?type=popular
```

## 🔍 Advanced Search API

### GET /api/search
Perform advanced search across all entities.

**Query Parameters:**
- `q`: Search query (minimum 2 characters)
- `type`: Search type (`all`, `books`, `users`, `borrowings`)
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 20)

**Example:**
```bash
GET /api/search?q=fiction&type=books&page=1&limit=10
```

### POST /api/search/advanced
Advanced search with complex filters.

**Request Body:**
```json
{
  "books": {
    "title": "Great",
    "author": "Fitzgerald",
    "genre": "Fiction",
    "available": true,
    "publishedYear": {
      "from": 1920,
      "to": 1930
    }
  },
  "users": {
    "role": "member",
    "membershipStatus": "active",
    "hasFines": false
  },
  "borrowings": {
    "status": "borrowed",
    "overdue": true
  },
  "dateRange": {
    "borrowDate": {
      "from": "2024-01-01",
      "to": "2024-12-31"
    }
  },
  "page": 1,
  "limit": 20
}
```

## 🔔 Notifications API

### GET /api/notifications
Get system notifications.

**Query Parameters:**
- `type`: Notification type (`all`, `overdue`, `due-soon`, `fines`)
- `userId` (optional): Filter by specific user

**Response:**
```json
{
  "data": {
    "notifications": [
      {
        "id": "64f1a2b3c4d5e6f7g8h9i0j1",
        "type": "overdue",
        "priority": 3,
        "title": "Overdue Book",
        "message": "\"The Great Gatsby\" is overdue by 5 days",
        "user": { "name": "John Doe", "email": "john@example.com" },
        "book": { "title": "The Great Gatsby", "author": "F. Scott Fitzgerald" },
        "daysOverdue": 5,
        "fineAmount": 2.50
      }
    ],
    "count": 1,
    "summary": {
      "overdue": 1,
      "dueSoon": 0,
      "fines": 0
    }
  }
}
```

### POST /api/notifications/send
Send notifications to users.

**Request Body:**
```json
{
  "type": "email",
  "recipients": [
    {
      "userId": "64f1a2b3c4d5e6f7g8h9i0j1",
      "email": "user@example.com"
    }
  ],
  "subject": "Book Due Reminder",
  "message": "Your book is due soon. Please return it to avoid fines."
}
```

## 📋 Audit Logs API

### GET /api/audit
Get audit logs with filtering.

**Query Parameters:**
- `userId` (optional): Filter by user
- `action` (optional): Filter by action type
- `resourceType` (optional): Filter by resource type
- `startDate` (optional): Start date
- `endDate` (optional): End date
- `success` (optional): Filter by success status
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 50)

### POST /api/audit
Create manual audit log entry.

**Request Body:**
```json
{
  "userId": "64f1a2b3c4d5e6f7g8h9i0j1",
  "action": "MANUAL_ACTION",
  "resourceType": "Book",
  "resourceId": "64f1a2b3c4d5e6f7g8h9i0j2",
  "details": {
    "description": "Manual intervention performed"
  },
  "success": true
}
```

## 💾 Backup and Restore API

### GET /api/backup
Create and download system backup.

**Query Parameters:**
- `format`: Backup format (`json` or `csv`)
- `includeAuditLogs`: Include audit logs (`true` or `false`)

### POST /api/backup/restore
Restore system from backup.

**Request Body:**
```json
{
  "backupData": {
    "metadata": { ... },
    "data": {
      "books": [...],
      "users": [...],
      "borrowRecords": [...]
    }
  },
  "options": {
    "clearExisting": false,
    "skipDuplicates": true
  }
}
```

### PUT /api/backup/list
List available backup files.

## 🏥 Health Check API

### GET /api/health
System health check endpoint.

**Response:**
```json
{
  "status": "healthy",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "uptime": 3600,
  "checks": {
    "database": { "status": "pass" },
    "memory": { "status": "pass", "message": "181.21MB used" }
  },
  "version": "1.0.0",
  "environment": "development"
}
```

## 🔒 Security Features

- **Authentication**: JWT-based authentication system
- **Authorization**: Role-based access control (member, librarian, admin)
- **Rate Limiting**: Built-in rate limiting to prevent abuse
- **Input Validation**: Comprehensive data validation and sanitization
- **Error Handling**: Structured error responses with proper HTTP status codes
- **Audit Logging**: Complete audit trail of all system actions
- **Security Headers**: Standard security headers included in responses

## 📈 Performance Features

- **Pagination**: All list endpoints support pagination
- **Indexing**: Optimized database indexes for better query performance
- **Caching**: Connection pooling and query optimization
- **Error Boundaries**: Graceful error handling with retry mechanisms
- **Health Monitoring**: Real-time system health monitoring

## 🚀 Getting Started

1. **Test Connection:** `npm run test-db`
2. **Setup Database:** `npm run setup`
3. **Seed Data:** `npm run seed`
4. **Start Application:** `npm run dev`

Your fully-fledged LMS backend is now ready to power your beautiful frontend! 🎉

## 📝 New Endpoints Summary

**Total Endpoints Added:**
- 🔐 Authentication: 1 endpoint
- 🔄 Book Management: 2 endpoints (renew, return)
- 💰 Fines Management: 3 endpoints
- 📊 Reports: 1 endpoint (6 report types)
- 🔍 Search: 2 endpoints
- 🔔 Notifications: 2 endpoints
- 📋 Audit Logs: 2 endpoints
- 💾 Backup/Restore: 3 endpoints
- 🏥 Health Check: 1 endpoint

**Total: 17+ new endpoints with comprehensive functionality!**
