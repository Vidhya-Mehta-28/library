# 🗄️ MongoDB Setup Guide for LMS Project

This guide will help you connect your Library Management System (LMS) project to MongoDB and get it running.

## 📋 Prerequisites

- Node.js (v18 or higher)
- npm or yarn
- MongoDB installed locally OR MongoDB Atlas account

## 🚀 Quick Setup

### 1. Install Dependencies

Your project already has the required dependencies installed:
- `mongoose` - MongoDB ODM
- `bcryptjs` - Password hashing
- `jsonwebtoken` - JWT authentication

### 2. Environment Configuration

Create a `.env.local` file in your project root with the following content:

```env
# MongoDB Connection String
# For local MongoDB:
MONGODB_URI=mongodb://localhost:27017/lms

# For MongoDB Atlas (replace with your connection string):
# MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/lms?retryWrites=true&w=majority

# JWT Secret (for future authentication features)
JWT_SECRET=your-super-secret-jwt-key-here

# Next.js Environment
NODE_ENV=development

# API Base URL
NEXT_PUBLIC_API_URL=http://localhost:3000/api
```

### 3. MongoDB Setup Options

#### Option A: Local MongoDB Installation

1. **Install MongoDB Community Edition:**
   - **Windows:** Download from [MongoDB Download Center](https://www.mongodb.com/try/download/community)
   - **macOS:** `brew install mongodb-community`
   - **Linux:** Follow [MongoDB Installation Guide](https://docs.mongodb.com/manual/installation/)

2. **Start MongoDB Service:**
   - **Windows:** MongoDB runs as a service automatically
   - **macOS:** `brew services start mongodb-community`
   - **Linux:** `sudo systemctl start mongod`

3. **Verify Connection:**
   ```bash
   mongosh
   # or
   mongo
   ```

#### Option B: MongoDB Atlas (Cloud)

1. **Create MongoDB Atlas Account:**
   - Go to [MongoDB Atlas](https://www.mongodb.com/atlas)
   - Sign up for a free account

2. **Create a Cluster:**
   - Choose "Free" tier (M0)
   - Select your preferred cloud provider and region
   - Click "Create"

3. **Set Up Database Access:**
   - Go to "Database Access" → "Add New Database User"
   - Create a username and password
   - Select "Read and write to any database"

4. **Set Up Network Access:**
   - Go to "Network Access" → "Add IP Address"
   - Add `0.0.0.0/0` for development (allows all IPs)
   - Or add your specific IP address

5. **Get Connection String:**
   - Click "Connect" on your cluster
   - Choose "Connect your application"
   - Copy the connection string
   - Replace `<password>` with your actual password
   - Update your `.env.local` file

### 4. Database Seeding

Run the database seeder to populate your database with sample data:

```bash
# Navigate to your project directory
cd lms

# Run the seeder
node scripts/seed.js
```

This will create:
- 5 sample books
- 4 sample users (admin, librarian, members)
- 1 sample borrow record

### 5. Start Your Application

```bash
# Development mode
npm run dev

# Or with yarn
yarn dev
```

Your application will be available at `http://localhost:3000`

## 🏗️ Project Structure

```
lms/
├── app/
│   ├── api/           # API routes
│   │   ├── books/     # Book management
│   │   ├── users/     # User management
│   │   └── borrow/    # Borrow/return operations
│   └── components/    # React components
├── lib/
│   └── mongodb.ts     # Database connection
├── models/            # Mongoose schemas
│   ├── Book.ts
│   ├── User.ts
│   └── BorrowRecord.ts
├── scripts/
│   └── seed.js        # Database seeder
└── .env.local         # Environment variables
```

## 🔧 Database Models

### Book Model
- Title, author, ISBN, genre
- Total and available copies
- Publication year and description
- Location information

### User Model
- Name, email, role (member/librarian/admin)
- Membership details and contact info
- Borrowing limits and fine tracking
- Address information

### BorrowRecord Model
- User and book references
- Borrow and due dates
- Return status and fine calculation
- Renewal tracking

## 🚨 Troubleshooting

### Connection Issues

1. **Check MongoDB Service:**
   ```bash
   # Windows
   services.msc  # Look for MongoDB service
   
   # macOS
   brew services list | grep mongodb
   
   # Linux
   sudo systemctl status mongod
   ```

2. **Verify Connection String:**
   - Ensure no spaces around `=`
   - Check username/password in Atlas connection string
   - Verify database name in URI

3. **Network Issues:**
   - Check firewall settings
   - Verify IP whitelist in Atlas
   - Test connection with MongoDB Compass

### Common Errors

1. **"MongoServerSelectionError":**
   - MongoDB service not running
   - Incorrect connection string
   - Network connectivity issues

2. **"Authentication failed":**
   - Wrong username/password
   - User doesn't have proper permissions

3. **"ECONNREFUSED":**
   - MongoDB not running on specified port
   - Wrong host/port in connection string

## 📚 API Endpoints

### Books
- `GET /api/books` - List all books
- `POST /api/books` - Create new book
- `PUT /api/books?id={id}` - Update book
- `DELETE /api/books?id={id}` - Delete book

### Users
- `GET /api/users` - List all users
- `POST /api/users` - Create new user
- `PUT /api/users?id={id}` - Update user
- `DELETE /api/users?id={id}` - Delete user

### Borrow Operations
- `GET /api/borrow` - List borrow records
- `POST /api/borrow` - Borrow a book
- `PUT /api/borrow` - Return a book

## 🔒 Security Considerations

1. **Environment Variables:**
   - Never commit `.env.local` to version control
   - Use strong, unique JWT secrets
   - Rotate database passwords regularly

2. **Database Security:**
   - Use strong authentication
   - Limit network access
   - Regular backups
   - Monitor for suspicious activity

3. **API Security:**
   - Input validation (already implemented)
   - Rate limiting (consider adding)
   - Authentication middleware (future enhancement)

## 🚀 Next Steps

1. **Authentication System:**
   - Implement user login/logout
   - JWT token management
   - Role-based access control

2. **Advanced Features:**
   - Book reservations
   - Fine management
   - Email notifications
   - Reports and analytics

3. **Production Deployment:**
   - Environment-specific configurations
   - Database optimization
   - Monitoring and logging
   - Backup strategies

## 📞 Support

If you encounter issues:

1. Check the troubleshooting section above
2. Verify your MongoDB connection
3. Check the browser console for errors
4. Review the server logs
5. Ensure all environment variables are set correctly

## 🎉 Success!

Once everything is set up, you should see:
- Your application running at `http://localhost:3000`
- Sample books and users in your database
- Working CRUD operations for books and users
- Functional borrow/return system

Your LMS is now connected to MongoDB and ready for development! 🎊
