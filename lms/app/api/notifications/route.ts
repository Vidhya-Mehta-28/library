import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import BorrowRecord from '@/models/BorrowRecord';
import User from '@/models/User';
import { 
  createApiResponse, 
  createErrorResponse, 
  handleDatabaseError 
} from '@/lib/db-utils';

// GET /api/notifications - Get notifications for overdue books, due soon, etc.
export async function GET(request: Request) {
  try {
    await dbConnect();
    
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type') || 'all';
    const userId = searchParams.get('userId');
    
    let notifications: any[] = [];
    
    switch (type) {
      case 'overdue':
        notifications = await getOverdueNotifications(userId);
        break;
      
      case 'due-soon':
        notifications = await getDueSoonNotifications(userId);
        break;
      
      case 'fines':
        notifications = await getFineNotifications(userId);
        break;
      
      case 'all':
      default:
        const [overdue, dueSoon, fines] = await Promise.all([
          getOverdueNotifications(userId),
          getDueSoonNotifications(userId),
          getFineNotifications(userId)
        ]);
        notifications = [...overdue, ...dueSoon, ...fines];
        break;
    }
    
    // Sort by priority and date
    notifications.sort((a, b) => {
      if (a.priority !== b.priority) {
        return b.priority - a.priority; // Higher priority first
      }
      return new Date(b.date).getTime() - new Date(a.date).getTime();
    });
    
    return createApiResponse({
      notifications,
      count: notifications.length,
      summary: {
        overdue: notifications.filter(n => n.type === 'overdue').length,
        dueSoon: notifications.filter(n => n.type === 'due-soon').length,
        fines: notifications.filter(n => n.type === 'fine').length
      }
    }, 'Notifications retrieved successfully');
    
  } catch (error) {
    console.error('Error fetching notifications:', error);
    return handleDatabaseError(error);
  }
}

// Get overdue book notifications
async function getOverdueNotifications(userId?: string | null) {
  const query: any = {
    returnDate: null,
    dueDate: { $lt: new Date() }
  };
  
  if (userId) {
    query.userId = userId;
  }
  
  const overdueRecords = await BorrowRecord.find(query)
    .populate('userId', 'name email')
    .populate('bookId', 'title author')
    .lean();
  
  return overdueRecords.map(record => ({
    id: record._id,
    type: 'overdue',
    priority: 3, // High priority
    title: 'Overdue Book',
    message: `"${record.bookId.title}" is overdue by ${Math.ceil((new Date().getTime() - new Date(record.dueDate).getTime()) / (1000 * 60 * 60 * 24))} days`,
    user: record.userId,
    book: record.bookId,
    date: record.dueDate,
    daysOverdue: Math.ceil((new Date().getTime() - new Date(record.dueDate).getTime()) / (1000 * 60 * 60 * 24)),
    fineAmount: record.fineAmount || 0
  }));
}

// Get due soon notifications
async function getDueSoonNotifications(userId?: string | null) {
  const threeDaysFromNow = new Date();
  threeDaysFromNow.setDate(threeDaysFromNow.getDate() + 3);
  
  const query: any = {
    returnDate: null,
    dueDate: { $lte: threeDaysFromNow, $gte: new Date() }
  };
  
  if (userId) {
    query.userId = userId;
  }
  
  const dueSoonRecords = await BorrowRecord.find(query)
    .populate('userId', 'name email')
    .populate('bookId', 'title author')
    .lean();
  
  return dueSoonRecords.map(record => {
    const daysUntilDue = Math.ceil((new Date(record.dueDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
    
    return {
      id: record._id,
      type: 'due-soon',
      priority: 2, // Medium priority
      title: 'Book Due Soon',
      message: `"${record.bookId.title}" is due in ${daysUntilDue} day${daysUntilDue !== 1 ? 's' : ''}`,
      user: record.userId,
      book: record.bookId,
      date: record.dueDate,
      daysUntilDue
    };
  });
}

// Get fine notifications
async function getFineNotifications(userId?: string | null) {
  const query: any = { fineAmount: { $gt: 0 } };
  
  if (userId) {
    query._id = userId;
  }
  
  const usersWithFines = await User.find(query)
    .select('name email fineAmount')
    .lean();
  
  return usersWithFines.map(user => ({
    id: `fine-${user._id}`,
    type: 'fine',
    priority: 2, // Medium priority
    title: 'Outstanding Fine',
    message: `Outstanding fine of $${user.fineAmount.toFixed(2)}`,
    user: {
      _id: user._id,
      name: user.name,
      email: user.email
    },
    date: new Date(), // Current date for sorting
    fineAmount: user.fineAmount
  }));
}

// POST /api/notifications/send - Send notification (email, SMS, etc.)
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { type, recipients, message, subject } = body;
    
    // Validate input
    if (!type || !recipients || !message) {
      return createErrorResponse('Type, recipients, and message are required', 400);
    }
    
    // In a real implementation, you would integrate with email/SMS services
    // For now, we'll just log the notification
    console.log('Sending notification:', {
      type,
      recipients: recipients.length,
      subject,
      message: message.substring(0, 100) + '...'
    });
    
    // Simulate sending notifications
    const results = recipients.map((recipient: any) => ({
      userId: recipient.userId,
      email: recipient.email,
      status: 'sent',
      sentAt: new Date()
    }));
    
    return createApiResponse({
      sent: results.length,
      failed: 0,
      results
    }, `${results.length} notifications sent successfully`);
    
  } catch (error) {
    console.error('Error sending notifications:', error);
    return handleDatabaseError(error);
  }
}