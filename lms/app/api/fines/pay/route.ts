import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import User from '@/models/User';
import { 
  createApiResponse, 
  createErrorResponse, 
  handleDatabaseError, 
  isValidObjectId 
} from '@/lib/db-utils';

// PUT /api/fines/pay - Pay fine
export async function PUT(request: Request) {
  try {
    await dbConnect();
    
    const body = await request.json();
    const { userId, amount, paymentMethod, librarianId } = body;
    
    // Validate input
    if (!userId || !amount) {
      return createErrorResponse('User ID and amount are required', 400);
    }
    
    if (!isValidObjectId(userId)) {
      return createErrorResponse('Invalid user ID format', 400);
    }
    
    if (amount <= 0) {
      return createErrorResponse('Payment amount must be greater than 0', 400);
    }
    
    // Find user
    const user = await User.findById(userId);
    if (!user) {
      return createErrorResponse('User not found', 404);
    }
    
    if (user.fineAmount === 0) {
      return createErrorResponse('User has no outstanding fines', 400);
    }
    
    if (amount > user.fineAmount) {
      return createErrorResponse(
        `Payment amount ($${amount}) exceeds outstanding fine ($${user.fineAmount})`,
        400
      );
    }
    
    // Pay fine
    const previousFine = user.fineAmount;
    await user.payFine(amount);
    
    // Create payment record (you might want to create a separate Payment model)
    const paymentRecord = {
      userId,
      amount,
      paymentMethod: paymentMethod || 'cash',
      librarianId,
      previousFine,
      remainingFine: user.fineAmount,
      paymentDate: new Date()
    };
    
    return createApiResponse({
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        previousFine,
        paidAmount: amount,
        remainingFine: user.fineAmount
      },
      payment: paymentRecord
    }, `Fine payment of $${amount} processed successfully`);
    
  } catch (error) {
    console.error('Error processing fine payment:', error);
    return handleDatabaseError(error);
  }
}