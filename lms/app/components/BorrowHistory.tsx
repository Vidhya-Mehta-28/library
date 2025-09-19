'use client';

import { useState, useEffect } from 'react';
import { useAuth } from './AuthProvider';

interface BorrowRecord {
  _id: string;
  user: {
    _id: string;
    name: string;
    email: string;
  };
  book: {
    _id: string;
    title: string;
    author: string;
    isbn?: string;
    genre?: string;
    publishedYear?: number;
    coverImage?: string;
    location?: string;
  };
  borrowDate: string;
  dueDate: string;
  returnDate?: string;
  status: 'active' | 'returned' | 'overdue';
  fineAmount: number;
  renewalCount: number;
  notes?: string;
  daysOverdue: number;
  daysUntilDue: number;
  isOverdue: boolean;
  librarianId?: string;
  createdAt: string;
  updatedAt: string;
}

export default function BorrowHistory() {
  const { token, user } = useAuth();
  const [records, setRecords] = useState<BorrowRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'active' | 'returned' | 'overdue'>('all');

  useEffect(() => {
    if (user) {
      fetchBorrowHistory();
    }
  }, [user]);

  const fetchBorrowHistory = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/borrow/history', {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const data = await response.json();
        setRecords(data.data || []);
      }
    } catch (error) {
      console.error('Error fetching borrow history:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredRecords = records.filter(record => {
    if (filter === 'all') return true;
    return record.status === filter;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300 border-blue-200 dark:border-blue-800';
      case 'returned':
        return 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 border-green-200 dark:border-green-800';
      case 'overdue':
        return 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300 border-red-200 dark:border-red-800';
      default:
        return 'bg-gray-100 dark:bg-gray-900/30 text-gray-800 dark:text-gray-300 border-gray-200 dark:border-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active':
        return '🔄';
      case 'returned':
        return '✅';
      case 'overdue':
        return '⚠️';
      default:
        return '📖';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getDaysDifference = (date1: string, date2: string) => {
    const d1 = new Date(date1);
    const d2 = new Date(date2);
    const diffTime = Math.abs(d2.getTime() - d1.getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-slate-600 dark:text-slate-300">Loading borrow history...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white/10 dark:bg-black/10 backdrop-blur-xl rounded-3xl p-8 border border-white/20 dark:border-white/10">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
              📚 Borrow History
            </h1>
            <p className="text-slate-600 dark:text-slate-300 mt-2">
              Track your borrowing activity and due dates
            </p>
          </div>

          {/* Filter Tabs */}
          <div className="flex bg-white/50 dark:bg-black/50 rounded-xl p-1">
            {[
              { key: 'all', label: 'All', count: records.length },
              { key: 'active', label: 'Active', count: records.filter(r => r.status === 'active').length },
              { key: 'returned', label: 'Returned', count: records.filter(r => r.status === 'returned').length },
              { key: 'overdue', label: 'Overdue', count: records.filter(r => r.status === 'overdue').length }
            ].map(({ key, label, count }) => (
              <button
                key={key}
                onClick={() => setFilter(key as any)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-300 ${
                  filter === key
                    ? 'bg-white dark:bg-gray-800 text-slate-900 dark:text-white shadow-lg'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {label} ({count})
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Records List */}
      {filteredRecords.length === 0 ? (
        <div className="bg-white/10 dark:bg-black/10 backdrop-blur-xl rounded-3xl p-12 text-center border border-white/20 dark:border-white/10">
          <div className="text-6xl mb-4">📭</div>
          <h3 className="text-xl font-semibold text-slate-900 dark:text-white mb-2">
            No borrow records found
          </h3>
          <p className="text-slate-600 dark:text-slate-300">
            {filter === 'all'
              ? "You haven't borrowed any books yet."
              : `No ${filter} borrow records found.`
            }
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredRecords.map((record) => (
            <div
              key={record._id}
              className="bg-white/10 dark:bg-black/10 backdrop-blur-xl rounded-2xl p-6 border border-white/20 dark:border-white/10 hover:shadow-xl transition-all duration-300 hover:scale-[1.02]"
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                {/* Book Info */}
                <div className="flex items-start space-x-4 flex-1">
                  <div className="w-12 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center text-white text-lg font-bold flex-shrink-0">
                    📖
                  </div>

                  <div className="flex-1 min-w-0">
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white truncate">
                      {record.book.title}
                    </h3>
                    <p className="text-slate-600 dark:text-slate-300 text-sm mb-2">
                      by {record.book.author}
                      {record.book.isbn && ` • ISBN: ${record.book.isbn}`}
                      {record.book.genre && ` • ${record.book.genre}`}
                      {record.book.publishedYear && ` • ${record.book.publishedYear}`}
                    </p>

                    {/* Dates */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                      <div>
                        <span className="text-slate-500 dark:text-slate-400">Borrowed:</span>
                        <p className="text-slate-900 dark:text-white font-medium">
                          {formatDate(record.borrowDate)}
                        </p>
                      </div>

                      <div>
                        <span className="text-slate-500 dark:text-slate-400">Due:</span>
                        <p className={`font-medium ${
                          record.isOverdue
                            ? 'text-red-600 dark:text-red-400'
                            : 'text-slate-900 dark:text-white'
                        }`}>
                          {formatDate(record.dueDate)}
                        </p>
                      </div>

                      {record.returnDate && (
                        <div>
                          <span className="text-slate-500 dark:text-slate-400">Returned:</span>
                          <p className="text-green-600 dark:text-green-400 font-medium">
                            {formatDate(record.returnDate)}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Additional Information */}
                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400 mt-2">
                      {record.renewalCount > 0 && (
                        <span className="flex items-center space-x-1">
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                          </svg>
                          <span>Renewed {record.renewalCount} time{record.renewalCount > 1 ? 's' : ''}</span>
                        </span>
                      )}

                      {record.book.location && (
                        <span className="flex items-center space-x-1">
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                          </svg>
                          <span>{record.book.location}</span>
                        </span>
                      )}

                      {record.notes && (
                        <span className="flex items-center space-x-1">
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                          <span className="truncate max-w-32">{record.notes}</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Status and Actions */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                  <div className={`px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(record.status)}`}>
                    <span className="mr-1">{getStatusIcon(record.status)}</span>
                    {record.status.charAt(0).toUpperCase() + record.status.slice(1)}
                  </div>

                  {record.fineAmount > 0 && (
                    <div className="text-red-600 dark:text-red-400 font-semibold">
                      Fine: ${record.fineAmount.toFixed(2)}
                    </div>
                  )}

                  {record.status === 'active' && record.isOverdue && (
                    <div className="text-red-600 dark:text-red-400 text-sm font-medium animate-pulse">
                      {record.daysOverdue} days overdue!
                    </div>
                  )}

                  {record.status === 'active' && !record.isOverdue && record.daysUntilDue <= 3 && (
                    <div className="text-orange-600 dark:text-orange-400 text-sm font-medium">
                      Due in {record.daysUntilDue} day{record.daysUntilDue !== 1 ? 's' : ''}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Summary Stats */}
      {records.length > 0 && (
        <div className="bg-white/10 dark:bg-black/10 backdrop-blur-xl rounded-3xl p-6 border border-white/20 dark:border-white/10">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Summary</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                {records.filter(r => r.status === 'active').length}
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300">Active Borrows</p>
            </div>

            <div className="text-center">
              <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                {records.filter(r => r.status === 'returned').length}
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300">Returned</p>
            </div>

            <div className="text-center">
              <div className="text-2xl font-bold text-red-600 dark:text-red-400">
                {records.filter(r => r.status === 'overdue').length}
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300">Overdue</p>
            </div>

            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                ${records.reduce((sum, r) => sum + (r.fineAmount || 0), 0)}
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300">Total Fines</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}