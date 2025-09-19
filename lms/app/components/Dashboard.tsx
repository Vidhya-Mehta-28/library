'use client';

import { useState } from 'react';
import { useAuth } from './AuthProvider';
import BookList from './BookList';
import UserList from './UserList';
import BorrowReturn from './BorrowReturn';
import LoginForm from './LoginForm';
import RegisterForm from './RegisterForm';
import DarkModeToggle from './DarkModeToggle';
import Statistics from './Statistics';
import UserProfile from './UserProfile';
import BorrowHistory from './BorrowHistory';
import FineManagement from './FineManagement';

export default function Dashboard() {
  const { user, login, logout, isLoading } = useAuth();
  const [activeTab, setActiveTab] = useState('books');
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');

  const tabs = [
    { id: 'books', name: 'Books', icon: '📚', description: 'Manage your book collection' },
    { id: 'users', name: 'Users', icon: '👥', description: 'Manage library users' },
    { id: 'borrow', name: 'Borrow & Return', icon: '🔄', description: 'Handle book transactions' },
    { id: 'history', name: 'History', icon: '📖', description: 'Your borrow history' },
    { id: 'fines', name: 'Fines', icon: '💰', description: 'Manage your fines' },
    { id: 'profile', name: 'Profile', icon: '👤', description: 'Manage your account' },
  ];

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-800 transition-all duration-500 relative overflow-hidden">
        {/* Glass morphism overlay */}
        <div className="absolute inset-0 bg-white/10 dark:bg-black/10 backdrop-blur-[1px]"></div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          {/* Hero Header */}
          <div className="text-center mb-16 fade-in">
            <div className="relative">
              {/* Background blur effect */}
              <div className="absolute inset-0 bg-gradient-to-r from-blue-600/20 via-purple-600/20 to-pink-600/20 rounded-3xl blur-3xl"></div>

              <div className="relative bg-white/10 dark:bg-black/10 backdrop-blur-xl rounded-3xl p-8 border border-white/20 dark:border-white/10 shadow-2xl">
                <div className="absolute top-4 right-4">
                  <DarkModeToggle />
                </div>

                <div className="text-center">
                  <div className="inline-flex items-center justify-center w-24 h-24 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full mb-8 shadow-2xl">
                    <span className="text-4xl">📚</span>
                  </div>

                  <h1 className="text-5xl md:text-6xl font-black bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent mb-6">
                    Library Management System
                  </h1>

                  <p className="text-xl md:text-2xl text-slate-600 dark:text-slate-300 max-w-3xl mx-auto leading-relaxed">
                    Streamline your library operations with our comprehensive management platform
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Auth Forms */}
          <div className="flex justify-center fade-in" style={{ animationDelay: '200ms' }}>
            <div className="w-full max-w-md">
              {authMode === 'login' ? (
                <LoginForm
                  onLogin={login}
                  onSwitchToRegister={() => setAuthMode('register')}
                />
              ) : (
                <RegisterForm
                  onRegister={() => setAuthMode('login')}
                  onSwitchToLogin={() => setAuthMode('login')}
                />
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="text-center mt-16">
            <div className="inline-flex items-center space-x-2 px-6 py-3 bg-white/10 dark:bg-black/10 backdrop-blur-xl rounded-full border border-white/20 dark:border-white/10">
              <span className="text-2xl">❤️</span>
              <p className="text-slate-600 dark:text-slate-300 font-medium">
                Built with love for modern library management
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-800 py-8 transition-all duration-500 relative overflow-hidden">
      {/* Glass morphism overlay */}
      <div className="absolute inset-0 bg-white/10 dark:bg-black/10 backdrop-blur-[1px]"></div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Header with User Info and Logout */}
        <div className="text-center mb-16 fade-in">
          <div className="relative">
            {/* Background blur effect */}
            <div className="absolute inset-0 bg-gradient-to-r from-blue-600/20 via-purple-600/20 to-pink-600/20 rounded-3xl blur-3xl"></div>

            <div className="relative bg-white/10 dark:bg-black/10 backdrop-blur-xl rounded-3xl p-8 border border-white/20 dark:border-white/10 shadow-2xl">
              <div className="absolute top-4 right-4 flex items-center space-x-3">
                <DarkModeToggle />
                <button
                  onClick={logout}
                  className="bg-white/20 hover:bg-white/30 dark:bg-black/20 dark:hover:bg-black/30 text-white px-6 py-2 rounded-xl transition-all duration-300 hover:scale-105 shadow-lg backdrop-blur-sm"
                >
                  Logout
                </button>
              </div>

              <div className="text-center">
                <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full mb-6 shadow-xl">
                  <span className="text-2xl font-bold text-white">
                    {user.name.charAt(0).toUpperCase()}
                  </span>
                </div>

                <h1 className="text-4xl md:text-5xl font-black bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent mb-4">
                  Welcome back, {user.name}!
                </h1>

                <p className="text-lg md:text-xl text-slate-600 dark:text-slate-300 max-w-2xl mx-auto mb-6 leading-relaxed">
                  Streamline your library operations with our comprehensive management platform
                </p>

                <div className="flex flex-wrap justify-center gap-4 text-sm">
                  <span className="px-4 py-2 bg-blue-100/80 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300 rounded-full backdrop-blur-sm border border-blue-200/50 dark:border-blue-800/50">
                    Role: {user.role}
                  </span>
                  <span className="px-4 py-2 bg-green-100/80 dark:bg-green-900/30 text-green-800 dark:text-green-300 rounded-full backdrop-blur-sm border border-green-200/50 dark:border-green-800/50">
                    Membership: {user.membershipStatus}
                  </span>
                  {user.fineAmount > 0 && (
                    <span className="px-4 py-2 bg-yellow-100/80 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300 rounded-full backdrop-blur-sm border border-yellow-200/50 dark:border-yellow-800/50">
                      Fine: ${user.fineAmount}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mb-12">
          <div className="bg-white/10 dark:bg-black/10 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/20 dark:border-white/10 p-3">
            <nav className="flex flex-wrap gap-3 justify-center">
              {tabs.map((tab, index) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex-1 min-w-[160px] flex flex-col items-center py-5 px-6 rounded-2xl font-semibold text-sm transition-all duration-300 hover:scale-105 relative overflow-hidden group ${
                    activeTab === tab.id
                      ? 'bg-gradient-to-br from-blue-500 to-purple-600 text-white shadow-xl scale-105'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white/20 dark:hover:bg-black/20 backdrop-blur-sm'
                  }`}
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  {/* Animated background for inactive tabs */}
                  {activeTab !== tab.id && (
                    <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 to-purple-600/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  )}

                  <span className="text-3xl mb-3 relative z-10 group-hover:scale-110 transition-transform duration-300">
                    {tab.icon}
                  </span>
                  <span className="font-bold text-base mb-1 relative z-10">{tab.name}</span>
                  <span className={`text-xs leading-tight text-center relative z-10 ${
                    activeTab === tab.id
                      ? 'text-blue-100'
                      : 'text-slate-500 dark:text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300'
                  }`}>
                    {tab.description}
                  </span>

                  {/* Active tab glow effect */}
                  {activeTab === tab.id && (
                    <div className="absolute inset-0 bg-gradient-to-br from-blue-400/20 to-purple-600/20 rounded-2xl blur-sm"></div>
                  )}
                </button>
              ))}
            </nav>
          </div>
        </div>

        {/* Statistics */}
        <Statistics />

        {/* Content Area */}
        <div className="bg-white/10 dark:bg-black/10 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/20 dark:border-white/10 p-8 fade-in relative overflow-hidden">
          {/* Subtle background pattern */}
          <div className="absolute inset-0 opacity-5">
            <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 via-transparent to-purple-500/10"></div>
          </div>

          <div className="relative z-10">
            {activeTab === 'books' && <BookList />}
            {activeTab === 'users' && <UserList />}
            {activeTab === 'borrow' && <BorrowReturn />}
            {activeTab === 'history' && <BorrowHistory />}
            {activeTab === 'fines' && <FineManagement />}
            {activeTab === 'profile' && <UserProfile />}
          </div>
        </div>

        {/* Footer */}
        <div className="text-center mt-16">
          <div className="inline-flex items-center space-x-2 px-6 py-3 bg-white/10 dark:bg-black/10 backdrop-blur-xl rounded-full border border-white/20 dark:border-white/10">
            <span className="text-2xl">❤️</span>
            <p className="text-slate-600 dark:text-slate-300 font-medium">
              Built with love for modern library management
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}