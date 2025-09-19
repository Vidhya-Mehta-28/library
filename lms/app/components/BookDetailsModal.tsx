'use client';

import { useState, useEffect } from 'react';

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

interface BookDetailsModalProps {
  book: Book | null;
  isOpen: boolean;
  onClose: () => void;
  onBorrow?: (bookId: string) => void;
  onReturn?: (bookId: string) => void;
  userRole?: string;
}

export default function BookDetailsModal({
  book,
  isOpen,
  onClose,
  onBorrow,
  onReturn,
  userRole = 'member'
}: BookDetailsModalProps) {
  const [isBorrowing, setIsBorrowing] = useState(false);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }

    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  if (!isOpen || !book) return null;

  const handleBorrow = async () => {
    if (!onBorrow) return;
    setIsBorrowing(true);
    try {
      await onBorrow(book._id);
      onClose();
    } catch (error) {
      console.error('Error borrowing book:', error);
    } finally {
      setIsBorrowing(false);
    }
  };

  const handleReturn = async () => {
    if (!onReturn) return;
    try {
      await onReturn(book._id);
      onClose();
    } catch (error) {
      console.error('Error returning book:', error);
    }
  };

  const getAvailabilityStatus = (available: number, total: number) => {
    if (available === 0) {
      return { text: 'Out of Stock', color: 'text-red-600', bgColor: 'bg-red-50 dark:bg-red-900/20' };
    } else if (available < total * 0.2) {
      return { text: 'Low Stock', color: 'text-orange-600', bgColor: 'bg-orange-50 dark:bg-orange-900/20' };
    } else {
      return { text: 'Available', color: 'text-green-600', bgColor: 'bg-green-50 dark:bg-green-900/20' };
    }
  };

  const availability = getAvailabilityStatus(book.availableCopies, book.totalCopies);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white dark:bg-gray-800 rounded-3xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300 transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          {/* Cover Image */}
          <div className="w-full h-64 bg-gradient-to-br from-blue-500 to-purple-600 rounded-t-3xl flex items-center justify-center">
            <div className="text-white text-8xl">📖</div>
          </div>
        </div>

        {/* Content */}
        <div className="p-8">
          {/* Title and Author */}
          <div className="mb-6">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              {book.title}
            </h1>
            <p className="text-xl text-gray-600 dark:text-gray-300 mb-4">
              by {book.author}
            </p>

            {/* Genre and Status */}
            <div className="flex flex-wrap gap-3 mb-4">
              <span className="px-3 py-1 bg-blue-100 dark:bg-blue-900/20 text-blue-800 dark:text-blue-300 rounded-full text-sm font-medium">
                {book.genre}
              </span>
              <span className={`px-3 py-1 ${availability.bgColor} ${availability.color} rounded-full text-sm font-medium`}>
                {availability.text}
              </span>
            </div>
          </div>

          {/* Book Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">ISBN</h3>
                <p className="text-gray-900 dark:text-white">{book.isbn || 'Not available'}</p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Published Year</h3>
                <p className="text-gray-900 dark:text-white">{book.publishedYear || 'Unknown'}</p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Location</h3>
                <p className="text-gray-900 dark:text-white">{book.location || 'Not specified'}</p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Available Copies</h3>
                <p className="text-gray-900 dark:text-white">{book.availableCopies} of {book.totalCopies}</p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Added Date</h3>
                <p className="text-gray-900 dark:text-white">
                  {book.createdAt ? new Date(book.createdAt).toLocaleDateString() : 'Unknown'}
                </p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Last Updated</h3>
                <p className="text-gray-900 dark:text-white">
                  {book.updatedAt ? new Date(book.updatedAt).toLocaleDateString() : 'Unknown'}
                </p>
              </div>
            </div>
          </div>

          {/* Description */}
          {book.description && (
            <div className="mb-8">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">Description</h3>
              <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                {book.description}
              </p>
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-4">
            {userRole === 'member' && book.availableCopies > 0 && onBorrow && (
              <button
                onClick={handleBorrow}
                disabled={isBorrowing}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-6 rounded-xl transition-colors disabled:opacity-50"
              >
                {isBorrowing ? 'Borrowing...' : 'Borrow Book'}
              </button>
            )}

            {userRole === 'librarian' && onReturn && (
              <button
                onClick={handleReturn}
                className="flex-1 bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-6 rounded-xl transition-colors"
              >
                Mark as Returned
              </button>
            )}

            <button
              onClick={onClose}
              className="flex-1 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-200 font-semibold py-3 px-6 rounded-xl transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}