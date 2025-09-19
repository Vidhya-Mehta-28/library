import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

// Configure dotenv to load .env.local
dotenv.config({ path: '.env.local' });

// Get the directory path for ES6 modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Import models using ES6 syntax
import Book from '../models/Book.ts';
import User from '../models/User.ts';
import BorrowRecord from '../models/BorrowRecord.ts';
import Fine from '../models/Fine.ts';

// Sample data
const sampleBooks = [
  {
    title: 'The Great Gatsby',
    author: 'F. Scott Fitzgerald',
    isbn: '978-0-7432-7356-5',
    publishedYear: 1925,
    genre: 'Fiction',
    totalCopies: 5,
    description: 'A story of the fabulously wealthy Jay Gatsby and his love for the beautiful Daisy Buchanan.',
    location: 'Fiction Section A'
  },
  {
    title: 'To Kill a Mockingbird',
    author: 'Harper Lee',
    isbn: '978-0-06-112008-4',
    publishedYear: 1960,
    genre: 'Fiction',
    totalCopies: 3,
    description: 'The story of young Scout Finch and her father Atticus in a racially divided Alabama town.',
    location: 'Fiction Section A'
  },
  {
    title: '1984',
    author: 'George Orwell',
    isbn: '978-0-452-28423-4',
    publishedYear: 1949,
    genre: 'Science Fiction',
    totalCopies: 2,
    description: 'A dystopian novel about totalitarianism and surveillance society.',
    location: 'Science Fiction Section B'
  },
  {
    title: 'The Hobbit',
    author: 'J.R.R. Tolkien',
    isbn: '978-0-261-10295-4',
    publishedYear: 1937,
    genre: 'Fantasy',
    totalCopies: 4,
    description: 'The adventure of Bilbo Baggins, a hobbit who embarks on a quest with thirteen dwarves.',
    location: 'Fantasy Section C'
  },
  {
    title: 'Pride and Prejudice',
    author: 'Jane Austen',
    isbn: '978-0-14-143951-8',
    publishedYear: 1813,
    genre: 'Romance',
    totalCopies: 3,
    description: 'The story of Elizabeth Bennet and Mr. Darcy in early 19th century England.',
    location: 'Romance Section D'
  }
];

const sampleUsers = [
  {
    name: 'John Doe',
    email: 'john@example.com',
    password: 'password123',
    role: 'member',
    phone: '+1-555-0123',
    address: {
      street: '123 Main St',
      city: 'Anytown',
      state: 'CA',
      zipCode: '90210'
    },
    maxBooksAllowed: 5
  },
  {
    name: 'Jane Smith',
    email: 'jane@example.com',
    password: 'password123',
    role: 'member',
    phone: '+1-555-0456',
    address: {
      street: '456 Oak Ave',
      city: 'Somewhere',
      state: 'NY',
      zipCode: '10001'
    },
    maxBooksAllowed: 5
  },
  {
    name: 'Admin User',
    email: 'admin@example.com',
    password: 'admin123',
    role: 'admin',
    phone: '+1-555-0789',
    address: {
      street: '789 Admin Blvd',
      city: 'Admin City',
      state: 'TX',
      zipCode: '75001'
    },
    maxBooksAllowed: 10
  },
  {
    name: 'Librarian User',
    email: 'librarian@example.com',
    password: 'librarian123',
    role: 'librarian',
    phone: '+1-555-0321',
    address: {
      street: '321 Library Ln',
      city: 'Booktown',
      state: 'IL',
      zipCode: '60001'
    },
    maxBooksAllowed: 8
  }
];

async function seedDatabase() {
  try {
    // Connect to MongoDB
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/lms';
    console.log('🔌 Connecting to MongoDB...');
    await mongoose.connect(mongoUri);
    console.log('✅ Connected to MongoDB successfully!');

    // Clear existing data
    console.log('🧹 Clearing existing data...');
    await Book.deleteMany({});
    await User.deleteMany({});
    await BorrowRecord.deleteMany({});
    await Fine.deleteMany({});
    console.log('✅ Existing data cleared');

    // Insert sample books
    console.log('📚 Creating sample books...');
    const createdBooks = await Book.insertMany(sampleBooks);
    console.log(`✅ Created ${createdBooks.length} books`);

    // Insert sample users
    console.log('👥 Creating sample users...');
    const createdUsers = await User.insertMany(sampleUsers);
    console.log(`✅ Created ${createdUsers.length} users`);

    // Create some sample borrow records
    console.log('📖 Creating sample borrow records...');
    const sampleBorrowRecords = [
      {
        userId: createdUsers[1]._id, // Jane Smith
        bookId: createdBooks[0]._id, // The Great Gatsby
        borrowDate: new Date('2024-01-15'),
        dueDate: new Date('2024-01-29'),
        status: 'borrowed',
        librarianId: createdUsers[3]._id // Librarian User
      },
      {
        userId: createdUsers[0]._id, // John Doe
        bookId: createdBooks[1]._id, // To Kill a Mockingbird
        borrowDate: new Date('2023-12-01'),
        dueDate: new Date('2023-12-15'),
        returnDate: new Date('2023-12-20'),
        status: 'returned',
        fineAmount: 2.50, // 5 days overdue * $0.50
        librarianId: createdUsers[3]._id
      },
      {
        userId: createdUsers[1]._id, // Jane Smith
        bookId: createdBooks[2]._id, // 1984
        borrowDate: new Date('2023-11-15'),
        dueDate: new Date('2023-11-29'),
        returnDate: new Date('2023-12-10'),
        status: 'returned',
        fineAmount: 5.50, // 11 days overdue * $0.50
        librarianId: createdUsers[3]._id
      },
      {
        userId: createdUsers[0]._id, // John Doe
        bookId: createdBooks[3]._id, // The Hobbit
        borrowDate: new Date('2023-10-01'),
        dueDate: new Date('2023-10-15'),
        status: 'overdue', // Still overdue
        librarianId: createdUsers[3]._id
      },
      {
        userId: createdUsers[1]._id, // Jane Smith
        bookId: createdBooks[4]._id, // Pride and Prejudice
        borrowDate: new Date('2024-01-01'),
        dueDate: new Date('2024-01-15'),
        status: 'lost',
        fineAmount: 25.00, // Lost book fee
        librarianId: createdUsers[3]._id
      }
    ];

    const createdBorrowRecords = await BorrowRecord.insertMany(sampleBorrowRecords);
    console.log(`✅ Created ${createdBorrowRecords.length} borrow records`);

    // Create sample fines
    console.log('💰 Creating sample fines...');
    const sampleFines = [
      {
        user: createdUsers[0]._id, // John Doe
        borrowRecord: createdBorrowRecords[1]._id, // To Kill a Mockingbird - returned late
        amount: 2.50,
        reason: 'Book returned 5 days overdue',
        status: 'pending'
      },
      {
        user: createdUsers[1]._id, // Jane Smith
        borrowRecord: createdBorrowRecords[2]._id, // 1984 - returned late
        amount: 5.50,
        reason: 'Book returned 11 days overdue',
        status: 'paid',
        paidAt: new Date('2023-12-15')
      },
      {
        user: createdUsers[0]._id, // John Doe
        borrowRecord: createdBorrowRecords[3]._id, // The Hobbit - overdue
        amount: 12.50, // Assuming current date is much later
        reason: 'Book is currently overdue',
        status: 'pending'
      },
      {
        user: createdUsers[1]._id, // Jane Smith
        borrowRecord: createdBorrowRecords[4]._id, // Pride and Prejudice - lost
        amount: 25.00,
        reason: 'Book reported as lost - replacement fee',
        status: 'paid',
        paidAt: new Date('2024-01-20')
      },
      {
        user: createdUsers[0]._id, // John Doe
        borrowRecord: createdBorrowRecords[1]._id, // Another fine for same book
        amount: 1.00,
        reason: 'Book damaged during borrowing period',
        status: 'pending'
      }
    ];

    const createdFines = await Fine.insertMany(sampleFines);
    console.log(`✅ Created ${createdFines.length} fines`);

    // Update book availability and user borrowed books
    console.log('🔄 Updating book availability and user records...');

    // Update availability for currently borrowed books
    const currentlyBorrowedBooks = [
      { book: createdBooks[0], user: createdUsers[1] }, // The Great Gatsby - Jane Smith
      { book: createdBooks[3], user: createdUsers[0] }, // The Hobbit - John Doe (overdue)
    ];

    for (const { book, user } of currentlyBorrowedBooks) {
      book.availableCopies = book.totalCopies - 1;
      await book.save();
      user.booksBorrowed.push(book._id);
      await user.save();
    }

    // Update availability for lost book
    const lostBook = createdBooks[4]; // Pride and Prejudice
    lostBook.availableCopies = lostBook.totalCopies - 1;
    await lostBook.save();
    createdUsers[1].booksBorrowed.push(lostBook._id); // Jane Smith
    await createdUsers[1].save();

    console.log('\n🎉 Database seeded successfully!');
    console.log('\n📊 Sample data created:');
    console.log(`   📚 ${createdBooks.length} books`);
    console.log(`   👥 ${createdUsers.length} users`);
    console.log(`   📖 ${createdBorrowRecords.length} borrow records`);
    console.log(`   💰 ${createdFines.length} fines`);
    console.log('\n🚀 You can now start using your LMS application!');
    console.log('\n💡 Sample fines include:');
    console.log('   - Overdue book fines ($0.50/day)');
    console.log('   - Lost book replacement fees ($25.00)');
    console.log('   - Book damage fees');
    console.log('   - Both pending and paid fines for testing');

  } catch (error) {
    console.error('❌ Error seeding database:', error);
    process.exit(1);
  } finally {
    // Close connection
    await mongoose.connection.close();
    console.log('🔌 Database connection closed');
  }
}

// Run the seeder
seedDatabase();
