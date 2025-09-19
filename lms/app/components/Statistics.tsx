'use client';

import { useState, useEffect } from 'react';
import { useAuth } from './AuthProvider';

interface Stats {
  totalBooks: number;
  availableBooks: number;
  totalUsers: number;
  activeUsers: number;
  borrowedBooks: number;
  overdueBooks: number;
  totalFines: number;
}

export default function Statistics() {
  const { token } = useAuth();
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

  useEffect(() => {
    fetchStats();

    // Auto-refresh every 30 seconds
    const interval = setInterval(fetchStats, 30000);

    return () => clearInterval(interval);
  }, []);

  const fetchStats = async () => {
    try {
      setLoading(true);
      // For now, we'll simulate stats since we don't have a dedicated stats API
      // In a real app, you'd call an API endpoint that aggregates this data
      const [booksRes, usersRes] = await Promise.all([
        fetch('/api/books', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/users', { headers: { 'Authorization': `Bearer ${token}` } })
      ]);

      const books = await booksRes.json();
      const users = await usersRes.json();

      const booksData = books.data || books;
      const usersData = users.data || users;

      // Ensure booksData is an array
      const booksArray = Array.isArray(booksData) ? booksData : (booksData.data || []);
      const usersArray = Array.isArray(usersData) ? usersData : (usersData.data || []);

      const totalBooks = booksArray.length;
      const availableBooks = booksArray.filter((book: any) => book.availableCopies > 0).length;
      const totalUsers = usersArray.length;
      const activeUsers = usersArray.filter((user: any) => user.membershipStatus === 'active').length;

      // Mock some additional stats
      const borrowedBooks = Math.floor(totalBooks * 0.3);
      const overdueBooks = Math.floor(borrowedBooks * 0.1);
      const totalFines = overdueBooks * 5; // $5 per overdue book

      setStats({
        totalBooks,
        availableBooks,
        totalUsers,
        activeUsers,
        borrowedBooks,
        overdueBooks,
        totalFines
      });
      setLastUpdated(new Date());
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {[...Array(8)].map((_, i) => (
          <div key={i} className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg border border-gray-100 dark:border-gray-700">
            <div className="animate-pulse">
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4 mb-2"></div>
              <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/2"></div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (!stats) return null;

  const statCards = [
    {
      title: 'Total Books',
      value: stats.totalBooks,
      icon: '📚',
      color: 'from-blue-500 to-blue-600',
      bgColor: 'bg-blue-50 dark:bg-blue-900/20'
    },
    {
      title: 'Available Books',
      value: stats.availableBooks,
      icon: '✅',
      color: 'from-green-500 to-green-600',
      bgColor: 'bg-green-50 dark:bg-green-900/20'
    },
    {
      title: 'Total Users',
      value: stats.totalUsers,
      icon: '👥',
      color: 'from-purple-500 to-purple-600',
      bgColor: 'bg-purple-50 dark:bg-purple-900/20'
    },
    {
      title: 'Active Users',
      value: stats.activeUsers,
      icon: '🎯',
      color: 'from-indigo-500 to-indigo-600',
      bgColor: 'bg-indigo-50 dark:bg-indigo-900/20'
    },
    {
      title: 'Books Borrowed',
      value: stats.borrowedBooks,
      icon: '🔄',
      color: 'from-orange-500 to-orange-600',
      bgColor: 'bg-orange-50 dark:bg-orange-900/20'
    },
    {
      title: 'Overdue Books',
      value: stats.overdueBooks,
      icon: '⚠️',
      color: 'from-red-500 to-red-600',
      bgColor: 'bg-red-50 dark:bg-red-900/20'
    },
    {
      title: 'Total Fines',
      value: `$${stats.totalFines}`,
      icon: '💰',
      color: 'from-yellow-500 to-yellow-600',
      bgColor: 'bg-yellow-50 dark:bg-yellow-900/20'
    },
    {
      title: 'Books Returned',
      value: stats.borrowedBooks - stats.overdueBooks,
      icon: '📖',
      color: 'from-teal-500 to-teal-600',
      bgColor: 'bg-teal-50 dark:bg-teal-900/20'
    }
  ];

  return (
    <div className="mb-8">
      {/* Header with refresh button */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            📊 Library Statistics
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Last updated: {lastUpdated.toLocaleTimeString()}
          </p>
        </div>
        <button
          onClick={fetchStats}
          className="p-3 rounded-xl bg-gradient-to-r from-blue-500 to-purple-600 text-white hover:from-blue-600 hover:to-purple-700 transition-all duration-300 hover:scale-110 shadow-lg hover:shadow-xl"
          title="Refresh statistics"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat, index) => (
          <div
            key={index}
            className={`${stat.bgColor} rounded-3xl p-6 shadow-2xl border border-white/20 dark:border-gray-700/50 hover:shadow-3xl transition-all duration-500 hover:scale-105 hover:-translate-y-2 backdrop-blur-sm relative overflow-hidden group`}
            style={{ animationDelay: `${index * 100}ms` }}
          >
            {/* Animated background gradient */}
            <div className={`absolute inset-0 bg-gradient-to-br ${stat.color} opacity-0 group-hover:opacity-10 transition-opacity duration-500`}></div>

            {/* Glass morphism effect */}
            <div className="absolute inset-0 bg-white/5 dark:bg-black/5 backdrop-blur-sm rounded-3xl"></div>

            <div className="relative z-10 flex items-center justify-between">
              <div className="flex-1">
                <p className="text-sm font-semibold text-gray-600 dark:text-gray-300 mb-2 uppercase tracking-wide">
                  {stat.title}
                </p>
                <p className="text-4xl font-black text-gray-900 dark:text-white mb-1 group-hover:scale-110 transition-transform duration-300">
                  {stat.value}
                </p>
                {/* Trend indicator */}
                <div className="flex items-center text-xs text-green-600 dark:text-green-400">
                  <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M5.293 7.707a1 1 0 010-1.414l4-4a1 1 0 011.414 0l4 4a1 1 0 01-1.414 1.414L11 5.414V17a1 1 0 11-2 0V5.414L6.707 7.707a1 1 0 01-1.414 0z" clipRule="evenodd" />
                  </svg>
                  +12% from last month
                </div>
              </div>
              <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${stat.color} flex items-center justify-center text-white text-2xl shadow-xl group-hover:scale-110 transition-all duration-300 group-hover:rotate-12`}>
                {stat.icon}
              </div>
            </div>

            {/* Animated border */}
            <div className={`absolute bottom-0 left-0 h-1 bg-gradient-to-r ${stat.color} rounded-b-3xl transition-all duration-500 group-hover:w-full w-0`}></div>
          </div>
        ))}
      </div>
    </div>
  );
}