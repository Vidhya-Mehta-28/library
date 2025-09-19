'use client';

import { useState, useEffect } from 'react';
import { useAuth } from './AuthProvider';
import { useNotification } from './Notification';

interface Book {
  _id: string;
  title: string;
  author: string;
  availableCopies: number;
  totalCopies: number;
  genre: string;
}

interface User {
  _id: string;
  name: string;
  email: string;
  role: string;
  booksBorrowed: Array<{_id: string; title: string; author: string}>;
}

interface BorrowRecord {
  _id: string;
  userId: {_id: string; name: string; email: string};
  bookId: {_id: string; title: string; author: string};
  borrowDate: string;
  dueDate: string;
  returnDate: string | null;
  status: string;
  fineAmount: number;
}

export default function BorrowReturn() {
  const { token } = useAuth();
  const { showNotification } = useNotification();
  const [books, setBooks] = useState<Book[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [borrowRecords, setBorrowRecords] = useState<BorrowRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [borrowing, setBorrowing] = useState(false);
  const [returning, setReturning] = useState<string | null>(null);

  const [selectedUser, setSelectedUser] = useState('');
  const [selectedBook, setSelectedBook] = useState('');
  const [searchUser, setSearchUser] = useState('');
  const [searchBook, setSearchBook] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);

      // Fetch books
      const booksResponse = await fetch('/api/books', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const booksResult = await booksResponse.json();
      const booksData = booksResult.data || booksResult;

      // Fetch users
      const usersResponse = await fetch('/api/users', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const usersResult = await usersResponse.json();
      const usersData = usersResult.data || usersResult;

      // Fetch borrow records
      const borrowResponse = await fetch('/api/borrow', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const borrowResult = await borrowResponse.json();
      const borrowData = borrowResult.data || borrowResult;

      setBooks(Array.isArray(booksData) ? booksData : []);
      setUsers(Array.isArray(usersData) ? usersData : []);
      setBorrowRecords(Array.isArray(borrowData) ? borrowData : []);
    } catch (error) {
      console.error('Error fetching data:', error);
      showNotification('Failed to load borrow data', 'error');
      setBooks([]);
      setUsers([]);
      setBorrowRecords([]);
    } finally {
      setLoading(false);
    }
  };

  const handleBorrow = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedUser || !selectedBook) {
      showNotification('Please select both a user and a book', 'error');
      return;
    }

    try {
      setBorrowing(true);
      const response = await fetch('/api/borrow', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          userId: selectedUser,
          bookId: selectedBook,
        }),
      });

      if (response.ok) {
        showNotification('Book borrowed successfully!', 'success');
        setSelectedUser('');
        setSelectedBook('');
        fetchData(); // Refresh data
      } else {
        const error = await response.json();
        showNotification(error.message || 'Failed to borrow book', 'error');
      }
    } catch (error) {
      console.error('Error borrowing book:', error);
      showNotification('Failed to borrow book', 'error');
    } finally {
      setBorrowing(false);
    }
  };

  const handleReturn = async (userId: string, bookId: string) => {
    try {
      setReturning(`${userId}-${bookId}`);
      const response = await fetch('/api/borrow/return', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          userId,
          bookId,
        }),
      });

      if (response.ok) {
        showNotification('Book returned successfully!', 'success');
        fetchData(); // Refresh data
      } else {
        const error = await response.json();
        showNotification(error.message || 'Failed to return book', 'error');
      }
    } catch (error) {
      console.error('Error returning book:', error);
      showNotification('Failed to return book', 'error');
    } finally {
      setReturning(null);
    }
  };

  const getDaysUntilDue = (dueDate: string) => {
    const today = new Date();
    const due = new Date(dueDate);
    const diffTime = due.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const getDueDateStatus = (dueDate: string) => {
    const daysUntilDue = getDaysUntilDue(dueDate);
    if (daysUntilDue < 0) {
      return { text: 'Overdue', color: 'text-red-600', bgColor: 'bg-red-50', borderColor: 'border-red-200' };
    } else if (daysUntilDue <= 3) {
      return { text: 'Due Soon', color: 'text-orange-600', bgColor: 'bg-orange-50', borderColor: 'border-orange-200' };
    } else {
      return { text: 'On Time', color: 'text-green-600', bgColor: 'bg-green-50', borderColor: 'border-green-200' };
    }
  };

  // Filter users and books based on search
  const filteredUsers = users.filter(user =>
    user.name.toLowerCase().includes(searchUser.toLowerCase()) ||
    user.email.toLowerCase().includes(searchUser.toLowerCase())
  );

  const filteredBooks = books.filter(book =>
    book.title.toLowerCase().includes(searchBook.toLowerCase()) ||
    book.author.toLowerCase().includes(searchBook.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-slate-600 dark:text-slate-300">Loading borrowing data...</p>
        </div>
      </div>
    );
  }

  // Get active borrowings (not returned yet)
  const activeBorrowings = borrowRecords.filter(record => !record.returnDate);
  const availableBooks = filteredBooks.filter(book => book.availableCopies > 0);

  return (
    <div className="space-y-8">
      {/* Header Section */}
      <div className="bg-white/10 dark:bg-black/10 backdrop-blur-xl rounded-3xl p-8 border border-white/20 dark:border-white/10">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-orange-500 to-red-600 rounded-full mb-6 shadow-xl">
            <span className="text-4xl">🔄</span>
          </div>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-orange-600 to-red-600 bg-clip-text text-transparent mb-4">
            Borrow & Return Books
          </h1>
          <p className="text-slate-600 dark:text-slate-300 text-lg max-w-2xl mx-auto">
            Manage book transactions and track borrowing status with real-time updates
          </p>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Borrow Book Form */}
        <div className="bg-white/10 dark:bg-black/10 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/20 dark:border-white/10 p-8">
          <div className="flex items-center space-x-4 mb-8">
            <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center text-white text-2xl font-bold shadow-xl">
              📖
            </div>
            <div>
              <h2 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                Borrow a Book
              </h2>
              <p className="text-slate-600 dark:text-slate-300">Select user and book to create a new borrowing</p>
            </div>
          </div>

          <form onSubmit={handleBorrow} className="space-y-6">
            {/* User Selection with Search */}
            <div>
              <label className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-3">
                👤 Select User
              </label>
              <div className="space-y-3">
                <input
                  type="text"
                  placeholder="Search users by name or email..."
                  value={searchUser}
                  onChange={(e) => setSearchUser(e.target.value)}
                  className="w-full px-4 py-3 bg-white/50 dark:bg-black/50 border border-slate-300 dark:border-slate-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all text-slate-900 dark:text-white placeholder-slate-500 dark:placeholder-slate-400"
                />
                <select
                  value={selectedUser}
                  onChange={(e) => setSelectedUser(e.target.value)}
                  className="w-full px-4 py-3 bg-white/50 dark:bg-black/50 border border-slate-300 dark:border-slate-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all text-slate-900 dark:text-white"
                >
                  <option value="">Choose a user</option>
                  {filteredUsers.map(user => (
                    <option key={user._id} value={user._id}>
                      {user.name} - {user.email} ({user.booksBorrowed.length} books borrowed)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Book Selection with Search */}
            <div>
              <label className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-3">
                📚 Select Book
              </label>
              <div className="space-y-3">
                <input
                  type="text"
                  placeholder="Search books by title or author..."
                  value={searchBook}
                  onChange={(e) => setSearchBook(e.target.value)}
                  className="w-full px-4 py-3 bg-white/50 dark:bg-black/50 border border-slate-300 dark:border-slate-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all text-slate-900 dark:text-white placeholder-slate-500 dark:placeholder-slate-400"
                />
                <select
                  value={selectedBook}
                  onChange={(e) => setSelectedBook(e.target.value)}
                  className="w-full px-4 py-3 bg-white/50 dark:bg-black/50 border border-slate-300 dark:border-slate-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all text-slate-900 dark:text-white"
                >
                  <option value="">Choose a book</option>
                  {availableBooks.map(book => (
                    <option key={book._id} value={book._id}>
                      {book.title} by {book.author} - {book.genre} ({book.availableCopies} available)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={borrowing || !selectedUser || !selectedBook}
              className="w-full bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white font-bold py-4 px-6 rounded-2xl transition-all duration-300 hover:scale-105 shadow-xl hover:shadow-2xl disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
            >
              {borrowing ? (
                <div className="flex items-center justify-center space-x-2">
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Processing...</span>
                </div>
              ) : (
                <div className="flex items-center justify-center space-x-2">
                  <span>📖</span>
                  <span>Borrow Book</span>
                </div>
              )}
            </button>
          </form>
        </div>
        
        {/* Available Books */}
        <div className="bg-white/10 dark:bg-black/10 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/20 dark:border-white/10 p-8">
          <div className="flex items-center space-x-4 mb-8">
            <div className="w-16 h-16 bg-gradient-to-br from-green-500 to-blue-600 rounded-2xl flex items-center justify-center text-white text-2xl font-bold shadow-xl">
              ✅
            </div>
            <div>
              <h2 className="text-2xl font-bold bg-gradient-to-r from-green-600 to-blue-600 bg-clip-text text-transparent">
                Available Books
              </h2>
              <p className="text-slate-600 dark:text-slate-300">{availableBooks.length} books ready for borrowing</p>
            </div>
          </div>

          <div className="max-h-96 overflow-y-auto space-y-4">
            {availableBooks.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-slate-400 dark:text-slate-500 mb-4">
                  <svg className="mx-auto h-16 w-16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                  </svg>
                </div>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">No books available</h3>
                <p className="text-slate-500 dark:text-slate-400">All books are currently borrowed</p>
              </div>
            ) : (
              availableBooks.map(book => (
                <div key={book._id} className="bg-white/20 dark:bg-black/20 backdrop-blur-sm rounded-2xl p-4 border border-white/30 dark:border-white/10 hover:bg-white/30 dark:hover:bg-black/30 transition-all duration-300 hover:scale-[1.02]">
                  <div className="flex items-center justify-between">
                    <div className="flex items-start space-x-4 flex-1">
                      <div className="w-12 h-16 bg-gradient-to-br from-slate-400 to-slate-600 rounded-lg flex items-center justify-center text-white text-lg font-bold flex-shrink-0">
                        📚
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-slate-900 dark:text-white truncate mb-1">
                          {book.title}
                        </h3>
                        <p className="text-sm text-slate-600 dark:text-slate-300 mb-2">
                          by {book.author}
                        </p>
                        <div className="flex items-center space-x-2">
                          <span className="px-2 py-1 bg-blue-100/80 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300 text-xs rounded-full">
                            {book.genre}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 text-sm px-3 py-1 rounded-full font-medium border border-green-200 dark:border-green-800">
                        {book.availableCopies} available
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
      
      {/* Active Borrowings */}
      <div className="bg-white/10 dark:bg-black/10 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/20 dark:border-white/10 p-8">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center space-x-4">
            <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-pink-600 rounded-2xl flex items-center justify-center text-white text-2xl font-bold shadow-xl">
              📋
            </div>
            <div>
              <h2 className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                Active Borrowings
              </h2>
              <p className="text-slate-600 dark:text-slate-300">{activeBorrowings.length} books currently borrowed</p>
            </div>
          </div>

          {/* Summary Stats */}
          <div className="grid grid-cols-3 gap-4 text-center">
            <div className="bg-white/20 dark:bg-black/20 backdrop-blur-sm rounded-xl p-3">
              <div className="text-lg font-bold text-blue-600 dark:text-blue-400">
                {activeBorrowings.filter(r => getDaysUntilDue(r.dueDate) < 0).length}
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-300">Overdue</div>
            </div>
            <div className="bg-white/20 dark:bg-black/20 backdrop-blur-sm rounded-xl p-3">
              <div className="text-lg font-bold text-orange-600 dark:text-orange-400">
                {activeBorrowings.filter(r => getDaysUntilDue(r.dueDate) <= 3 && getDaysUntilDue(r.dueDate) >= 0).length}
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-300">Due Soon</div>
            </div>
            <div className="bg-white/20 dark:bg-black/20 backdrop-blur-sm rounded-xl p-3">
              <div className="text-lg font-bold text-green-600 dark:text-green-400">
                {activeBorrowings.filter(r => getDaysUntilDue(r.dueDate) > 3).length}
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-300">On Time</div>
            </div>
          </div>
        </div>
        
        {activeBorrowings.length === 0 ? (
          <div className="text-center py-16">
            <div className="text-slate-400 dark:text-slate-500 mb-6">
              <svg className="mx-auto h-20 w-20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <h3 className="text-xl font-semibold text-slate-900 dark:text-white mb-3">No active borrowings</h3>
            <p className="text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              All books are currently available in the library. No books are currently borrowed.
            </p>
          </div>
        ) : (
          <div className="grid gap-6">
            {activeBorrowings.map(record => {
              const user = record.userId;
              const book = record.bookId;
              const dueStatus = getDueDateStatus(record.dueDate);
              const daysUntilDue = getDaysUntilDue(record.dueDate);
              const isReturning = returning === `${record.userId._id}-${record.bookId._id}`;

              return (
                <div key={record._id} className="bg-white/20 dark:bg-black/20 backdrop-blur-xl rounded-3xl p-6 border border-white/30 dark:border-white/10 hover:shadow-2xl transition-all duration-300 hover:scale-[1.01]">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                    {/* Book and User Info */}
                    <div className="flex items-start space-x-6 flex-1">
                      <div className="flex-shrink-0">
                        <div className="w-16 h-20 bg-gradient-to-br from-purple-500 to-pink-600 rounded-2xl flex items-center justify-center text-white text-2xl font-bold shadow-xl">
                          📚
                        </div>
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-1">
                              {book?.title || 'Unknown Book'}
                            </h3>
                            <p className="text-slate-600 dark:text-slate-300 text-sm">
                              by {book?.author || 'Unknown Author'}
                            </p>
                          </div>
                          <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${dueStatus.bgColor} ${dueStatus.color} ${dueStatus.borderColor}`}>
                            {dueStatus.text}
                          </span>
                        </div>

                        {/* Borrower Info */}
                        <div className="bg-white/30 dark:bg-black/30 backdrop-blur-sm rounded-xl p-4 mb-4">
                          <div className="flex items-center space-x-3">
                            <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white text-sm font-bold">
                              {user?.name?.charAt(0).toUpperCase() || '?'}
                            </div>
                            <div>
                              <p className="text-sm font-medium text-slate-900 dark:text-white">
                                Borrowed by: {user?.name || 'Unknown User'}
                              </p>
                              <p className="text-xs text-slate-600 dark:text-slate-300">
                                {user?.email || 'No email'}
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Date Information */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                          <div className="bg-white/20 dark:bg-black/20 backdrop-blur-sm rounded-lg p-3">
                            <div className="flex items-center space-x-2 mb-1">
                              <svg className="w-4 h-4 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                              </svg>
                              <span className="text-slate-500 dark:text-slate-400 font-medium">Borrowed</span>
                            </div>
                            <p className="text-slate-900 dark:text-white font-semibold">
                              {new Date(record.borrowDate).toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric'
                              })}
                            </p>
                          </div>

                          <div className="bg-white/20 dark:bg-black/20 backdrop-blur-sm rounded-lg p-3">
                            <div className="flex items-center space-x-2 mb-1">
                              <svg className="w-4 h-4 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </svg>
                              <span className="text-slate-500 dark:text-slate-400 font-medium">Due Date</span>
                            </div>
                            <p className={`font-semibold ${
                              daysUntilDue < 0 ? 'text-red-600 dark:text-red-400' :
                              daysUntilDue <= 3 ? 'text-orange-600 dark:text-orange-400' :
                              'text-slate-900 dark:text-white'
                            }`}>
                              {new Date(record.dueDate).toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric'
                              })}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                              {daysUntilDue < 0
                                ? `${Math.abs(daysUntilDue)} days overdue`
                                : daysUntilDue === 0
                                ? 'Due today'
                                : `${daysUntilDue} days left`
                              }
                            </p>
                          </div>

                          <div className="bg-white/20 dark:bg-black/20 backdrop-blur-sm rounded-lg p-3">
                            <div className="flex items-center space-x-2 mb-1">
                              <svg className="w-4 h-4 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </svg>
                              <span className="text-slate-500 dark:text-slate-400 font-medium">Status</span>
                            </div>
                            <p className="text-slate-900 dark:text-white font-semibold">
                              Active
                            </p>
                            {record.fineAmount > 0 && (
                              <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                                Fine: ${record.fineAmount}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Return Button */}
                    <div className="flex-shrink-0">
                      <button
                        onClick={() => handleReturn(record.userId._id, record.bookId._id)}
                        disabled={isReturning}
                        className="w-full lg:w-auto bg-gradient-to-r from-red-500 to-pink-600 hover:from-red-600 hover:to-pink-700 text-white font-bold py-4 px-8 rounded-2xl transition-all duration-300 hover:scale-105 shadow-xl hover:shadow-2xl disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 flex items-center justify-center space-x-3"
                      >
                        {isReturning ? (
                          <>
                            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                            <span>Processing...</span>
                          </>
                        ) : (
                          <>
                            <span className="text-xl">📥</span>
                            <span>Return Book</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}