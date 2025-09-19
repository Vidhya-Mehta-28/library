import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Book from '@/models/Book';
import User from '@/models/User';
import BorrowRecord from '@/models/BorrowRecord';
import { 
  createApiResponse, 
  createErrorResponse, 
  handleDatabaseError 
} from '@/lib/db-utils';

// GET /api/reports - Get comprehensive library reports
export async function GET(request: Request) {
  try {
    await dbConnect();
    
    const { searchParams } = new URL(request.url);
    const reportType = searchParams.get('type') || 'overview';
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    
    let dateFilter = {};
    if (startDate && endDate) {
      dateFilter = {
        createdAt: {
          $gte: new Date(startDate),
          $lte: new Date(endDate)
        }
      };
    }
    
    switch (reportType) {
      case 'overview':
        return await getOverviewReport();
      
      case 'books':
        return await getBooksReport(dateFilter);
      
      case 'users':
        return await getUsersReport(dateFilter);
      
      case 'borrowing':
        return await getBorrowingReport(dateFilter);
      
      case 'fines':
        return await getFinesReport(dateFilter);
      
      case 'popular':
        return await getPopularBooksReport(dateFilter);
      
      default:
        return createErrorResponse('Invalid report type', 400);
    }
    
  } catch (error) {
    console.error('Error generating report:', error);
    return handleDatabaseError(error);
  }
}

// Overview Report
async function getOverviewReport() {
  const [
    totalBooks,
    totalUsers,
    totalBorrowings,
    activeBorrowings,
    overdueBorrowings,
    totalFines,
    availableBooks
  ] = await Promise.all([
    Book.countDocuments(),
    User.countDocuments(),
    BorrowRecord.countDocuments(),
    BorrowRecord.countDocuments({ returnDate: null }),
    BorrowRecord.countDocuments({ 
      returnDate: null, 
      dueDate: { $lt: new Date() } 
    }),
    User.aggregate([
      { $group: { _id: null, total: { $sum: '$fineAmount' } } }
    ]),
    Book.aggregate([
      { $group: { _id: null, total: { $sum: '$availableCopies' } } }
    ])
  ]);
  
  const report = {
    overview: {
      totalBooks,
      totalUsers,
      totalBorrowings,
      activeBorrowings,
      overdueBorrowings,
      totalFines: totalFines[0]?.total || 0,
      availableBooks: availableBooks[0]?.total || 0
    },
    generatedAt: new Date()
  };
  
  return createApiResponse(report, 'Overview report generated successfully');
}

// Books Report
async function getBooksReport(dateFilter: any) {
  const [
    booksByGenre,
    recentlyAdded,
    mostBorrowed,
    leastBorrowed
  ] = await Promise.all([
    Book.aggregate([
      { $group: { _id: '$genre', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]),
    Book.find(dateFilter).sort({ createdAt: -1 }).limit(10),
    Book.aggregate([
      {
        $lookup: {
          from: 'borrowrecords',
          localField: '_id',
          foreignField: 'bookId',
          as: 'borrowings'
        }
      },
      { $addFields: { borrowCount: { $size: '$borrowings' } } },
      { $sort: { borrowCount: -1 } },
      { $limit: 10 }
    ]),
    Book.aggregate([
      {
        $lookup: {
          from: 'borrowrecords',
          localField: '_id',
          foreignField: 'bookId',
          as: 'borrowings'
        }
      },
      { $addFields: { borrowCount: { $size: '$borrowings' } } },
      { $sort: { borrowCount: 1 } },
      { $limit: 10 }
    ])
  ]);
  
  const report = {
    booksByGenre,
    recentlyAdded,
    mostBorrowed,
    leastBorrowed,
    generatedAt: new Date()
  };
  
  return createApiResponse(report, 'Books report generated successfully');
}

// Users Report
async function getUsersReport(dateFilter: any) {
  const [
    usersByRole,
    usersByStatus,
    newMembers,
    activeUsers,
    usersWithFines
  ] = await Promise.all([
    User.aggregate([
      { $group: { _id: '$role', count: { $sum: 1 } } }
    ]),
    User.aggregate([
      { $group: { _id: '$membershipStatus', count: { $sum: 1 } } }
    ]),
    User.find(dateFilter).sort({ createdAt: -1 }).limit(10),
    User.aggregate([
      {
        $lookup: {
          from: 'borrowrecords',
          localField: '_id',
          foreignField: 'userId',
          as: 'borrowings'
        }
      },
      { $addFields: { borrowCount: { $size: '$borrowings' } } },
      { $sort: { borrowCount: -1 } },
      { $limit: 10 }
    ]),
    User.find({ fineAmount: { $gt: 0 } }).sort({ fineAmount: -1 }).limit(10)
  ]);
  
  const report = {
    usersByRole,
    usersByStatus,
    newMembers,
    activeUsers,
    usersWithFines,
    generatedAt: new Date()
  };
  
  return createApiResponse(report, 'Users report generated successfully');
}

// Borrowing Report
async function getBorrowingReport(dateFilter: any) {
  const [
    borrowingsByMonth,
    borrowingsByStatus,
    averageBorrowingPeriod,
    renewalStats
  ] = await Promise.all([
    BorrowRecord.aggregate([
      { $match: dateFilter },
      {
        $group: {
          _id: {
            year: { $year: '$borrowDate' },
            month: { $month: '$borrowDate' }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]),
    BorrowRecord.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]),
    BorrowRecord.aggregate([
      { $match: { returnDate: { $ne: null } } },
      {
        $addFields: {
          borrowingPeriod: {
            $divide: [
              { $subtract: ['$returnDate', '$borrowDate'] },
              1000 * 60 * 60 * 24
            ]
          }
        }
      },
      {
        $group: {
          _id: null,
          averageDays: { $avg: '$borrowingPeriod' }
        }
      }
    ]),
    BorrowRecord.aggregate([
      {
        $group: {
          _id: null,
          totalRenewals: { $sum: '$renewalCount' },
          averageRenewals: { $avg: '$renewalCount' }
        }
      }
    ])
  ]);
  
  const report = {
    borrowingsByMonth,
    borrowingsByStatus,
    averageBorrowingPeriod: averageBorrowingPeriod[0]?.averageDays || 0,
    renewalStats: renewalStats[0] || { totalRenewals: 0, averageRenewals: 0 },
    generatedAt: new Date()
  };
  
  return createApiResponse(report, 'Borrowing report generated successfully');
}

// Fines Report
async function getFinesReport(dateFilter: any) {
  const [
    totalFines,
    finesByUser,
    overdueBooks,
    finesTrend
  ] = await Promise.all([
    User.aggregate([
      { $group: { _id: null, total: { $sum: '$fineAmount' } } }
    ]),
    User.find({ fineAmount: { $gt: 0 } })
      .sort({ fineAmount: -1 })
      .limit(20)
      .select('name email fineAmount'),
    BorrowRecord.find({
      returnDate: null,
      dueDate: { $lt: new Date() }
    }).populate('userId', 'name email').populate('bookId', 'title author'),
    BorrowRecord.aggregate([
      { $match: { fineAmount: { $gt: 0 } } },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' }
          },
          totalFines: { $sum: '$fineAmount' },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ])
  ]);
  
  const report = {
    totalOutstandingFines: totalFines[0]?.total || 0,
    finesByUser,
    overdueBooks,
    finesTrend,
    generatedAt: new Date()
  };
  
  return createApiResponse(report, 'Fines report generated successfully');
}

// Popular Books Report
async function getPopularBooksReport(dateFilter: any) {
  const popularBooks = await Book.aggregate([
    {
      $lookup: {
        from: 'borrowrecords',
        localField: '_id',
        foreignField: 'bookId',
        as: 'borrowings'
      }
    },
    {
      $addFields: {
        borrowCount: { $size: '$borrowings' },
        currentlyBorrowed: {
          $size: {
            $filter: {
              input: '$borrowings',
              cond: { $eq: ['$$this.returnDate', null] }
            }
          }
        }
      }
    },
    { $sort: { borrowCount: -1 } },
    { $limit: 20 },
    {
      $project: {
        title: 1,
        author: 1,
        genre: 1,
        borrowCount: 1,
        currentlyBorrowed: 1,
        availableCopies: 1,
        totalCopies: 1
      }
    }
  ]);
  
  const report = {
    popularBooks,
    generatedAt: new Date()
  };
  
  return createApiResponse(report, 'Popular books report generated successfully');
}