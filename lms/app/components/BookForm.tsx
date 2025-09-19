'use client';

import { useState } from 'react';

interface BookFormProps {
  book?: {
    _id?: string;
    id?: string; // For backward compatibility
    title: string;
    author: string;
    isbn?: string;
    publishedYear?: number;
    genre: string;
    totalCopies: number;
  };
  onSubmit: (book: any) => void;
  onCancel: () => void;
}

export default function BookForm({ book, onSubmit, onCancel }: BookFormProps) {
  const [formData, setFormData] = useState({
    title: book?.title || '',
    author: book?.author || '',
    isbn: book?.isbn || '',
    publishedYear: book?.publishedYear || new Date().getFullYear(),
    genre: book?.genre || '',
    totalCopies: book?.totalCopies || 1,
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'publishedYear' || name === 'totalCopies' ? Number(value) : value,
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const bookId = book?._id || book?.id;
    onSubmit({
      ...formData,
      _id: bookId, // Ensure we use _id for MongoDB
      id: bookId,  // Keep id for backward compatibility
    });
  };

  const genreOptions = [
    'Fiction', 'Non-Fiction', 'Science', 'History', 'Biography', 
    'Technology', 'Philosophy', 'Poetry', 'Mystery', 'Romance',
    'Fantasy', 'Science Fiction', 'Horror', 'Comedy', 'Drama'
  ];

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="bg-gradient-to-r from-green-600 to-blue-600 rounded-2xl p-8 text-white shadow-xl">
        <div className="text-center">
          <h2 className="text-3xl font-bold mb-2">
            {(book?._id || book?.id) ? '✏️ Edit Book' : '📚 Add New Book'}
          </h2>
          <p className="text-green-100 text-lg">
            {(book?._id || book?.id) ? 'Update book information' : 'Add a new book to your library collection'}
          </p>
        </div>
      </div>

      {/* Form Section */}
      <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-8">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Title and Author Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">
                <span className="flex items-center space-x-2">
                  <span>📖</span>
                  <span>Book Title *</span>
                </span>
              </label>
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleChange}
                required
                placeholder="Enter book title"
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200 text-gray-700 placeholder-gray-400"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">
                <span className="flex items-center space-x-2">
                  <span>✍️</span>
                  <span>Author *</span>
                </span>
              </label>
              <input
                type="text"
                name="author"
                value={formData.author}
                onChange={handleChange}
                required
                placeholder="Enter author name"
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200 text-gray-700 placeholder-gray-400"
              />
            </div>
          </div>

          {/* ISBN and Published Year Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">
                <span className="flex items-center space-x-2">
                  <span>🏷️</span>
                  <span>ISBN</span>
                </span>
              </label>
              <input
                type="text"
                name="isbn"
                value={formData.isbn}
                onChange={handleChange}
                placeholder="Enter ISBN (optional)"
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200 text-gray-700 placeholder-gray-400"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">
                <span className="flex items-center space-x-2">
                  <span>📅</span>
                  <span>Published Year</span>
                </span>
              </label>
              <input
                type="number"
                name="publishedYear"
                value={formData.publishedYear}
                onChange={handleChange}
                min="1000"
                max={new Date().getFullYear() + 1}
                placeholder="Enter publication year"
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200 text-gray-700 placeholder-gray-400"
              />
            </div>
          </div>

          {/* Genre Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              <span className="flex items-center space-x-2">
                <span>🎭</span>
                <span>Genre</span>
              </span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {genreOptions.map((genre) => (
                <label
                  key={genre}
                  className={`relative flex flex-col items-center p-3 border-2 rounded-xl cursor-pointer transition-all duration-200 ${
                    formData.genre.toLowerCase() === genre.toLowerCase()
                      ? 'border-green-500 bg-green-50 ring-2 ring-green-200'
                      : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="genre"
                    value={genre}
                    checked={formData.genre.toLowerCase() === genre.toLowerCase()}
                    onChange={handleChange}
                    className="sr-only"
                  />
                  <span className="font-medium text-gray-900 text-sm text-center">{genre}</span>
                  {formData.genre.toLowerCase() === genre.toLowerCase() && (
                    <div className="absolute top-1 right-1 w-3 h-3 bg-green-500 rounded-full flex items-center justify-center">
                      <svg className="w-1.5 h-1.5 text-white" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    </div>
                  )}
                </label>
              ))}
            </div>
            <div className="mt-3">
              <input
                type="text"
                name="genre"
                value={formData.genre}
                onChange={handleChange}
                placeholder="Or type a custom genre"
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200 text-gray-700 placeholder-gray-400"
              />
            </div>
          </div>

          {/* Total Copies */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              <span className="flex items-center space-x-2">
                <span>📚</span>
                <span>Total Copies *</span>
              </span>
            </label>
            <div className="flex items-center space-x-4">
              <input
                type="number"
                name="totalCopies"
                value={formData.totalCopies}
                onChange={handleChange}
                min="1"
                max="100"
                required
                className="w-32 px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200 text-gray-700"
              />
              <span className="text-sm text-gray-600">
                {formData.totalCopies === 1 ? 'copy' : 'copies'} available for borrowing
              </span>
            </div>
          </div>
          
          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row justify-end space-y-3 sm:space-y-0 sm:space-x-4 pt-6 border-t border-gray-200">
            <button
              type="button"
              onClick={onCancel}
              className="px-6 py-3 border border-gray-300 rounded-xl text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500 transition-all duration-200 font-medium"
            >
              <span className="flex items-center space-x-2">
                <span>❌</span>
                <span>Cancel</span>
              </span>
            </button>
            <button
              type="submit"
              className="px-6 py-3 bg-gradient-to-r from-green-600 to-blue-600 hover:from-green-700 hover:to-blue-700 text-white rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 transition-all duration-200 hover:scale-105 shadow-lg font-medium"
            >
              <span className="flex items-center space-x-2">
                <span>{(book?._id || book?.id) ? '💾' : '📚'}</span>
                <span>{(book?._id || book?.id) ? 'Update Book' : 'Add Book'}</span>
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}