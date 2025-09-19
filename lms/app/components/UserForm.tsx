'use client';

import { useState } from 'react';

interface UserFormProps {
  user?: {
    id?: string;
    name: string;
    email: string;
    role: string;
  };
  onSubmit: (user: any) => void;
  onCancel: () => void;
}

export default function UserForm({ user, onSubmit, onCancel }: UserFormProps) {
  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    role: user?.role || 'member',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      ...user,
      ...formData,
    });
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'admin':
        return '👑';
      case 'librarian':
        return '📚';
      case 'member':
        return '👤';
      default:
        return '👤';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl p-8 text-white shadow-xl">
        <div className="text-center">
          <h2 className="text-3xl font-bold mb-2">
            {user?.id ? '✏️ Edit User' : '➕ Add New User'}
          </h2>
          <p className="text-blue-100 text-lg">
            {user?.id ? 'Update user information' : 'Create a new library user account'}
          </p>
        </div>
      </div>

      {/* Form Section */}
      <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-8">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Name Field */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              <span className="flex items-center space-x-2">
                <span>👤</span>
                <span>Full Name *</span>
              </span>
            </label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              required
              placeholder="Enter user's full name"
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 text-gray-700 placeholder-gray-400"
            />
          </div>
          
          {/* Email Field */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              <span className="flex items-center space-x-2">
                <span>📧</span>
                <span>Email Address *</span>
              </span>
            </label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              required
              placeholder="Enter user's email address"
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 text-gray-700 placeholder-gray-400"
            />
          </div>
          
          {/* Role Field */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              <span className="flex items-center space-x-2">
                <span>🎭</span>
                <span>Role *</span>
              </span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { value: 'member', label: 'Member', icon: '👤', description: 'Regular library member' },
                { value: 'librarian', label: 'Librarian', icon: '📚', description: 'Library staff member' },
                { value: 'admin', label: 'Admin', icon: '👑', description: 'System administrator' },
              ].map((roleOption) => (
                <label
                  key={roleOption.value}
                  className={`relative flex flex-col items-center p-4 border-2 rounded-xl cursor-pointer transition-all duration-200 ${
                    formData.role === roleOption.value
                      ? 'border-blue-500 bg-blue-50 ring-2 ring-blue-200'
                      : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="role"
                    value={roleOption.value}
                    checked={formData.role === roleOption.value}
                    onChange={handleChange}
                    className="sr-only"
                  />
                  <span className="text-2xl mb-2">{roleOption.icon}</span>
                  <span className="font-semibold text-gray-900 text-sm">{roleOption.label}</span>
                  <span className="text-xs text-gray-500 text-center mt-1">{roleOption.description}</span>
                  {formData.role === roleOption.value && (
                    <div className="absolute top-2 right-2 w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center">
                      <svg className="w-2.5 h-2.5 text-white" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    </div>
                  )}
                </label>
              ))}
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
              className="px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-200 hover:scale-105 shadow-lg font-medium"
            >
              <span className="flex items-center space-x-2">
                <span>{user?.id ? '💾' : '➕'}</span>
                <span>{user?.id ? 'Update User' : 'Add User'}</span>
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}