'use client';

import { useState, useEffect } from 'react';
import { useAuth } from './AuthProvider';
import { useNotification } from './Notification';

interface FineRecord {
  _id: string;
  borrowRecord: {
    _id: string;
    book: {
      title: string;
      author: string;
    };
    borrowDate: string;
    dueDate: string;
  };
  amount: number;
  reason: string;
  status: 'pending' | 'paid';
  createdAt: string;
  paidAt?: string;
}

export default function FineManagement() {
  const { token, user } = useAuth();
  const { showNotification } = useNotification();
  const [fines, setFines] = useState<FineRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [payingFine, setPayingFine] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      fetchFines();
    }
  }, [user]);

  const fetchFines = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/fines/user', {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const data = await response.json();
        setFines(data.data || []);
      }
    } catch (error) {
      console.error('Error fetching fines:', error);
      showNotification('Failed to load fines', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handlePayFine = async (fineId: string) => {
    try {
      setPayingFine(fineId);
      const response = await fetch(`/api/fines/pay/${fineId}`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        showNotification('Fine paid successfully!', 'success');
        fetchFines(); // Refresh the list
      } else {
        const error = await response.json();
        showNotification(error.message || 'Failed to pay fine', 'error');
      }
    } catch (error) {
      console.error('Error paying fine:', error);
      showNotification('Failed to pay fine', 'error');
    } finally {
      setPayingFine(null);
    }
  };

  const pendingFines = fines.filter(fine => fine.status === 'pending');
  const paidFines = fines.filter(fine => fine.status === 'paid');
  const totalPendingAmount = pendingFines.reduce((sum, fine) => sum + fine.amount, 0);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-slate-600 dark:text-slate-300">Loading fines...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="bg-white/10 dark:bg-black/10 backdrop-blur-xl rounded-3xl p-8 border border-white/20 dark:border-white/10">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-red-600 to-orange-600 bg-clip-text text-transparent">
              💰 Fine Management
            </h1>
            <p className="text-slate-600 dark:text-slate-300 mt-2">
              View and pay your outstanding library fines
            </p>
          </div>

          {totalPendingAmount > 0 && (
            <div className="bg-red-100 dark:bg-red-900/30 rounded-2xl p-4 border border-red-200 dark:border-red-800">
              <p className="text-red-800 dark:text-red-300 text-sm font-medium">Total Pending</p>
              <p className="text-2xl font-bold text-red-600 dark:text-red-400">${totalPendingAmount}</p>
            </div>
          )}
        </div>
      </div>

      {/* Pending Fines */}
      {pendingFines.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center">
            <span className="mr-2">⏰</span>
            Pending Fines ({pendingFines.length})
          </h2>

          {pendingFines.map((fine) => (
            <div
              key={fine._id}
              className="bg-white/10 dark:bg-black/10 backdrop-blur-xl rounded-2xl p-6 border border-red-200 dark:border-red-800/50 hover:shadow-xl transition-all duration-300"
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                {/* Fine Details */}
                <div className="flex-1">
                  <div className="flex items-start space-x-4">
                    <div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-xl flex items-center justify-center">
                      <span className="text-red-600 dark:text-red-400 text-xl">⚠️</span>
                    </div>

                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-1">
                        {fine.borrowRecord.book.title}
                      </h3>
                      <p className="text-slate-600 dark:text-slate-300 text-sm mb-2">
                        by {fine.borrowRecord.book.author}
                      </p>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="text-slate-500 dark:text-slate-400">Borrowed:</span>
                          <p className="text-slate-900 dark:text-white">
                            {formatDate(fine.borrowRecord.borrowDate)}
                          </p>
                        </div>

                        <div>
                          <span className="text-slate-500 dark:text-slate-400">Due Date:</span>
                          <p className="text-red-600 dark:text-red-400 font-medium">
                            {formatDate(fine.borrowRecord.dueDate)}
                          </p>
                        </div>
                      </div>

                      <p className="text-slate-600 dark:text-slate-300 text-sm mt-2">
                        <span className="font-medium">Reason:</span> {fine.reason}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Amount and Action */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                  <div className="text-center">
                    <p className="text-2xl font-bold text-red-600 dark:text-red-400">
                      ${fine.amount}
                    </p>
                    <p className="text-sm text-slate-500 dark:text-slate-400">Amount Due</p>
                  </div>

                  <button
                    onClick={() => handlePayFine(fine._id)}
                    disabled={payingFine === fine._id}
                    className="px-6 py-3 bg-gradient-to-r from-green-500 to-blue-600 text-white rounded-xl hover:from-green-600 hover:to-blue-700 transition-all duration-300 hover:scale-105 shadow-lg disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                  >
                    {payingFine === fine._id ? (
                      <div className="flex items-center space-x-2">
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        <span>Processing...</span>
                      </div>
                    ) : (
                      'Pay Fine'
                    )}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Paid Fines */}
      {paidFines.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center">
            <span className="mr-2">✅</span>
            Paid Fines ({paidFines.length})
          </h2>

          {paidFines.map((fine) => (
            <div
              key={fine._id}
              className="bg-white/10 dark:bg-black/10 backdrop-blur-xl rounded-2xl p-6 border border-green-200 dark:border-green-800/50 opacity-75"
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="flex items-start space-x-4 flex-1">
                  <div className="w-12 h-12 bg-green-100 dark:bg-green-900/30 rounded-xl flex items-center justify-center">
                    <span className="text-green-600 dark:text-green-400 text-xl">✓</span>
                  </div>

                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-1">
                      {fine.borrowRecord.book.title}
                    </h3>
                    <p className="text-slate-600 dark:text-slate-300 text-sm mb-2">
                      by {fine.borrowRecord.book.author}
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-slate-500 dark:text-slate-400">Paid Amount:</span>
                        <p className="text-green-600 dark:text-green-400 font-medium">
                          ${fine.amount}
                        </p>
                      </div>

                      <div>
                        <span className="text-slate-500 dark:text-slate-400">Paid Date:</span>
                        <p className="text-slate-900 dark:text-white">
                          {fine.paidAt ? formatDate(fine.paidAt) : 'Unknown'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="text-green-600 dark:text-green-400 font-semibold">
                  PAID
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* No Fines */}
      {fines.length === 0 && (
        <div className="bg-white/10 dark:bg-black/10 backdrop-blur-xl rounded-3xl p-12 text-center border border-white/20 dark:border-white/10">
          <div className="text-6xl mb-4">🎉</div>
          <h3 className="text-xl font-semibold text-slate-900 dark:text-white mb-2">
            No fines found!
          </h3>
          <p className="text-slate-600 dark:text-slate-300">
            Great job! You don't have any outstanding fines.
          </p>
        </div>
      )}

      {/* Summary */}
      {fines.length > 0 && (
        <div className="bg-white/10 dark:bg-black/10 backdrop-blur-xl rounded-3xl p-6 border border-white/20 dark:border-white/10">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Fine Summary</h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-red-600 dark:text-red-400">
                {pendingFines.length}
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300">Pending Fines</p>
            </div>

            <div className="text-center">
              <div className="text-2xl font-bold text-red-600 dark:text-red-400">
                ${totalPendingAmount}
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300">Amount Due</p>
            </div>

            <div className="text-center">
              <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                {paidFines.length}
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300">Paid Fines</p>
            </div>

            <div className="text-center">
              <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                ${paidFines.reduce((sum, fine) => sum + fine.amount, 0)}
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300">Total Paid</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}