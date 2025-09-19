import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import AuditLog from '@/models/AuditLog';
import { 
  createApiResponse, 
  createErrorResponse, 
  handleDatabaseError 
} from '@/lib/db-utils';

// GET /api/audit - Get audit logs
export async function GET(request: Request) {
  try {
    await dbConnect();
    
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const action = searchParams.get('action');
    const resourceType = searchParams.get('resourceType');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const success = searchParams.get('success');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');
    
    const filters = {
      userId,
      action,
      resourceType,
      startDate,
      endDate,
      success: success ? success === 'true' : undefined,
      page,
      limit
    };
    
    // Get audit logs
    let query: any = {};
    if (userId) query.userId = userId;
    if (action) query.action = action;
    if (resourceType) query.resourceType = resourceType;
    if (success !== null && success !== undefined) query.success = success === 'true';
    if (startDate || endDate) {
      query.timestamp = {};
      if (startDate) query.timestamp.$gte = new Date(startDate);
      if (endDate) query.timestamp.$lte = new Date(endDate);
    }

    const skip = (page - 1) * limit;
    const auditLogs = await AuditLog.find(query)
      .populate('userId', 'name email role')
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(limit)
      .lean();
    
    const total = await AuditLog.countDocuments(query);
    const totalPages = Math.ceil(total / limit);
    
    // Get summary statistics
    const summary = await AuditLog.aggregate([
      { $match: query },
      {
        $group: {
          _id: null,
          totalActions: { $sum: 1 },
          successfulActions: { $sum: { $cond: ['$success', 1, 0] } },
          failedActions: { $sum: { $cond: ['$success', 0, 1] } }
        }
      }
    ]);
    
    const summaryData = summary[0] || {
      totalActions: 0,
      successfulActions: 0,
      failedActions: 0
    };
    
    return createApiResponse({
      logs: auditLogs,
      pagination: {
        page,
        limit,
        total,
        totalPages
      },
      summary: summaryData
    }, 'Audit logs retrieved successfully');
    
  } catch (error) {
    console.error('Error fetching audit logs:', error);
    return handleDatabaseError(error);
  }
}

// POST /api/audit - Create audit log entry (for manual logging)
export async function POST(request: Request) {
  try {
    await dbConnect();
    
    const body = await request.json();
    const { userId, action, resourceType, resourceId, details, success, errorMessage } = body;
    
    // Validate required fields
    if (!userId || !action || !resourceType) {
      return createErrorResponse('userId, action, and resourceType are required', 400);
    }
    
    // Create audit log entry
    const logEntry: any = {
      userId,
      action,
      resourceType,
      resourceId,
      details: details || {},
      success: success !== false, // Default to true if not specified
      errorMessage
    };

    // Extract IP and User Agent from request if available
    if (request) {
      logEntry.ipAddress = request.headers.get('x-forwarded-for') ||
                           request.headers.get('x-real-ip') ||
                           'unknown';
      logEntry.userAgent = request.headers.get('user-agent') || 'unknown';
    }

    await AuditLog.create(logEntry);
    
    return createApiResponse(null, 'Audit log entry created successfully', 201);
    
  } catch (error) {
    console.error('Error creating audit log:', error);
    return handleDatabaseError(error);
  }
}