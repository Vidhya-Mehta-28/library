'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from './AuthProvider';
import BookForm from './BookForm';
import BookDetailsModal from './BookDetailsModal';
import AdvancedSearch from './AdvancedSearch';

interface Book {
  _id: string;
  title: string;
  author: string;
  isbn?: string;
  publishedYear?: number;
  genre: string;
  availableCopies: number;
  totalCopies: number;
  description?: string;
  coverImage?: string;
  location?: string;
  createdAt?: string;
  updatedAt?: string;
}

export default function BookList() {
  const { token, user } = useAuth();
  const [books, setBooks] = useState<Book[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  useEffect(() => {
    // Initial load - trigger search with empty filters
    if (refreshTrigger === 0) {
      setRefreshTrigger(1);
    }
  }, []);

  const handleAddBook = useCallback(() => {
    setEditingBook(null);
    setShowForm(true);
  }, []);

  const handleEditBook = useCallback((book: Book) => {
    const bookForForm = {
      ...book,
      id: book._id
    };
    setEditingBook(bookForForm as any);
    setShowForm(true);
  }, []);

  const handleDeleteBook = useCallback(async (id: string) => {
    if (!confirm('Are you sure you want to delete this book?')) {
      return;
    }

    try {
      const response = await fetch(`/api/books?id=${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        setRefreshTrigger(prev => prev + 1);
      } else {
        const error = await response.json();
        alert(`Error: ${error.error}`);
      }
    } catch (error) {
      console.error('Error deleting book:', error);
      alert('Error deleting book');
    }
  }, [token]);

  const handleSubmitBook = useCallback(async (book: any) => {
    try {
      if (book._id) {
        const response = await fetch(`/api/books?id=${book._id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(book),
        });

        if (!response.ok) {
          const error = await response.json();
          throw new Error(error.error);
        }
      } else {
        const response = await fetch('/api/books', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(book),
        });

        if (!response.ok) {
          const error = await response.json();
          throw new Error(error.error);
        }
      }

      setShowForm(false);
      setRefreshTrigger(prev => prev + 1);
    } catch (error: any) {
      console.error('Error saving book:', error);
      alert(`Error saving book: ${error.message || error}`);
    }
  }, [token]);

  const handleCancelForm = useCallback(() => {
    setShowForm(false);
    setEditingBook(null);
  }, []);

  const handleViewDetails = useCallback((book: Book) => {
    setSelectedBook(book);
    setShowModal(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setShowModal(false);
    setSelectedBook(null);
  }, []);

  const handleBorrowBook = useCallback(async (bookId: string) => {
    alert('Borrow functionality would be implemented here');
  }, []);

  const handleReturnBook = useCallback(async (bookId: string) => {
    alert('Return functionality would be implemented here');
  }, []);

  const getGenreColor = useCallback((genre: string) => {
    const colors = {
      'fiction': 'bg-blue-100 text-blue-800 border-blue-200',
      'non-fiction': 'bg-green-100 text-green-800 border-green-200',
      'science': 'bg-purple-100 text-purple-800 border-purple-200',
      'history': 'bg-orange-100 text-orange-800 border-orange-200',
      'biography': 'bg-pink-100 text-pink-800 border-pink-200',
      'technology': 'bg-indigo-100 text-indigo-800 border-indigo-200',
      'philosophy': 'bg-yellow-100 text-yellow-800 border-yellow-200',
      'poetry': 'bg-red-100 text-red-800 border-red-200',
    };
    return colors[genre.toLowerCase() as keyof typeof colors] || 'bg-gray-100 text-gray-800 border-gray-200';
  }, []);

  const getAvailabilityStatus = useCallback((available: number, total: number) => {
    if (available === 0) {
      return {
        text: 'Out of Stock',
        color: 'text-red-600',
        bgColor: 'bg-red-50',
        borderColor: 'border-red-200'
      };
    } else if (available < total * 0.2) {
      return {
        text: 'Low Stock',
        color: 'text-orange-600',
        bgColor: 'bg-orange-50',
        borderColor: 'border-orange-200'
      };
    } else {
      return {
        text: 'In Stock',
        color: 'text-green-600',
        bgColor: 'bg-green-50',
        borderColor: 'border-green-200'
      };
    }
  }, []);

  // Memoize the rendered books to prevent unnecessary re-renders
  const renderedBooks = useMemo(() => books.map((book) => {
    const availability = getAvailabilityStatus(book.availableCopies, book.totalCopies);
    return (
      <div key={book._id} className="card-enhanced">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between space-y-4 lg:space-y-0">
          {/* Book Info */}
          <div className="flex items-start space-x-4">
            <div className="flex-shrink-0">
              <div className="w-16 h-16 gradient-primary rounded-2xl flex items-center justify-center text-white text-2xl font-bold shadow-lg">
                📖
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <h3 className="heading heading-3 text-gray-900 truncate flex-1">{book.title}</h3>
                <span className={`badge ${getGenreColor(book.genre)}`}>
                  {book.genre}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600 mb-3">
                <div className="flex items-center space-x-1">
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                  <span className="font-medium">{book.author}</span>
                </div>
                <div className="flex items-center space-x-1">
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <span>ISBN: {book.isbn}</span>
                </div>
                <div className="flex items-center space-x-1">
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <span>{book.publishedYear}</span>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <span className={`badge ${availability.bgColor} ${availability.color} ${availability.borderColor}`}>
                  {availability.text}
                </span>
                <span className="text-sm text-gray-600">
                  {book.availableCopies} of {book.totalCopies} copies available
                </span>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center space-x-3">
            <button
              className="btn btn-info btn-sm"
              onClick={() => handleViewDetails(book)}
            >
              <svg className="h-4 w-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
              View
            </button>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => handleEditBook(book)}
            >
              <svg className="h-4 w-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
              Edit
            </button>
            <button
              className="btn btn-error btn-sm"
              onClick={() => handleDeleteBook(book._id)}
            >
              <svg className="h-4 w-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
              Delete
            </button>
          </div>
        </div>
      </div>
    );
  }), [books, getAvailabilityStatus, getGenreColor, handleViewDetails, handleEditBook, handleDeleteBook]);


  if (showForm) {
    return (
      <BookForm
        book={editingBook || undefined}
        onSubmit={handleSubmitBook}
        onCancel={handleCancelForm}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="gradient-primary rounded-2xl p-6 text-white shadow-xl">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center space-y-4 md:space-y-0">
          <div>
            <h2 className="heading heading-2 mb-2">📚 Book Collection</h2>
            <p className="text-blue-100 text-lg">Manage your library's literary treasures</p>
          </div>
          <button
            className="btn btn-primary btn-lg"
            onClick={handleAddBook}
          >
            <span className="flex items-center space-x-2">
              <span className="text-xl">+</span>
              <span>Add New Book</span>
            </span>
          </button>
        </div>
      </div>

      {/* Advanced Search */}
      <AdvancedSearch
        onResultsChange={setBooks}
        refreshTrigger={refreshTrigger}
      />

      {/* Books List */}
      {books.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-lg p-12 text-center border border-gray-100">
          <div className="text-gray-400 mb-4">
            <svg className="mx-auto h-16 w-16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No books found</h3>
          <p className="text-gray-500">Get started by adding your first book to the collection.</p>
        </div>
      ) : (
        <div className="grid gap-6">
          {renderedBooks}
        </div>
      )}

      {/* Book Details Modal */}
      <BookDetailsModal
        book={selectedBook}
        isOpen={showModal}
        onClose={handleCloseModal}
        onBorrow={handleBorrowBook}
        onReturn={handleReturnBook}
        userRole={user?.role}
      />
    </div>
  );
}