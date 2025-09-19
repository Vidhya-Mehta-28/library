import mongoose from 'mongoose';

const AuditLogSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User ID is required']
  },
  action: {
    type: String,
    required: [true, 'Action is required'],
    enum: [
      'CREATE_BOOK', 'UPDATE_BOOK', 'DELETE_BOOK',
      'CREATE_USER', 'UPDATE_USER', 'DELETE_USER',
      'BORROW_BOOK', 'RETURN_BOOK', 'RENEW_BOOK',
      'ADD_FINE', 'PAY_FINE',
      'LOGIN', 'LOGOUT',
      'VIEW_REPORT', 'EXPORT_DATA'
    ]
  },
  resourceType: {
    type: String,
    required: [true, 'Resource type is required'],
    enum: ['Book', 'User', 'BorrowRecord', 'Fine', 'Report', 'Auth']
  },
  resourceId: {
    type: mongoose.Schema.Types.ObjectId,
    required: false // Some actions might not have a specific resource
  },
  details: {
    type: mongoose.Schema.Types.Mixed, // Flexible object to store action details
    default: {}
  },
  ipAddress: {
    type: String,
    required: false
  },
  userAgent: {
    type: String,
    required: false
  },
  timestamp: {
    type: Date,
    default: Date.now,
    index: true
  },
  success: {
    type: Boolean,
    default: true
  },
  errorMessage: {
    type: String,
    required: false
  }
}, {
  timestamps: true
});

// Index for better query performance
AuditLogSchema.index({ userId: 1, timestamp: -1 });
AuditLogSchema.index({ action: 1, timestamp: -1 });
AuditLogSchema.index({ resourceType: 1, resourceId: 1 });
AuditLogSchema.index({ timestamp: -1 });

// Static method to log an action
AuditLogSchema.statics.logAction = async function(
  userId: mongoose.Types.ObjectId,
  action: string,
  resourceType: string,
  resourceId?: mongoose.Types.ObjectId,
  details?: any,
  request?: Request,
  success: boolean = true,
  errorMessage?: string
) {
  try {
    const logEntry: any = {
      userId,
      action,
      resourceType,
      resourceId,
      details: details || {},
      success,
      errorMessage
    };

    // Extract IP and User Agent from request if available
    if (request) {
      // In a real deployment, you might get IP from headers like x-forwarded-for
      logEntry.ipAddress = request.headers.get('x-forwarded-for') ||
                           request.headers.get('x-real-ip') ||
                           'unknown';
      logEntry.userAgent = request.headers.get('user-agent') || 'unknown';
    }

    await this.create(logEntry);
  } catch (error) {
    console.error('Failed to create audit log:', error);
    // Don't throw error to avoid breaking the main operation
  }
};

// Static method to get audit logs with filtering
AuditLogSchema.statics.getAuditLogs = function(filters: any = {}, options: any = {}) {
  const {
    userId,
    action,
    resourceType,
    startDate,
    endDate,
    success,
    page = 1,
    limit = 50
  } = filters;

  let query: any = {};

  if (userId) query.userId = userId;
  if (action) query.action = action;
  if (resourceType) query.resourceType = resourceType;
  if (success !== undefined) query.success = success;

  if (startDate || endDate) {
    query.timestamp = {};
    if (startDate) query.timestamp.$gte = new Date(startDate);
    if (endDate) query.timestamp.$lte = new Date(endDate);
  }

  const skip = (page - 1) * limit;

  return this.find(query)
    .populate('userId', 'name email role')
    .sort({ timestamp: -1 })
    .skip(skip)
    .limit(limit)
    .lean();
};

export default mongoose.models.AuditLog || mongoose.model('AuditLog', AuditLogSchema);