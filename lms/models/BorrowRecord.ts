import mongoose from 'mongoose';

const BorrowRecordSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User ID is required']
  },
  bookId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Book',
    required: [true, 'Book ID is required']
  },
  borrowDate: {
    type: Date,
    required: [true, 'Borrow date is required'],
    default: Date.now
  },
  dueDate: {
    type: Date,
    required: [true, 'Due date is required']
  },
  returnDate: {
    type: Date,
    default: null
  },
  status: {
    type: String,
    enum: ['borrowed', 'returned', 'overdue', 'lost'],
    default: 'borrowed'
  },
  fineAmount: {
    type: Number,
    default: 0,
    min: [0, 'Fine amount cannot be negative']
  },
  notes: {
    type: String,
    maxlength: [500, 'Notes cannot be more than 500 characters']
  },
  librarianId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  renewalCount: {
    type: Number,
    default: 0,
    max: [3, 'Maximum renewals allowed is 3']
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for days overdue
BorrowRecordSchema.virtual('daysOverdue').get(function() {
  if (this.returnDate || this.status === 'returned') {
    return 0;
  }
  
  const now = new Date();
  const due = new Date(this.dueDate);
  const diffTime = due.getTime() - now.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  return diffDays < 0 ? Math.abs(diffDays) : 0;
});

// Virtual for is overdue
BorrowRecordSchema.virtual('isOverdue').get(function() {
  return this.daysOverdue > 0;
});

// Virtual for days until due
BorrowRecordSchema.virtual('daysUntilDue').get(function() {
  if (this.returnDate || this.status === 'returned') {
    return null;
  }
  
  const now = new Date();
  const due = new Date(this.dueDate);
  const diffTime = due.getTime() - now.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  return diffDays > 0 ? diffDays : 0;
});

// Index for better query performance
BorrowRecordSchema.index({ userId: 1, bookId: 1 });
BorrowRecordSchema.index({ status: 1 });
BorrowRecordSchema.index({ dueDate: 1 });
BorrowRecordSchema.index({ borrowDate: 1 });
BorrowRecordSchema.index({ returnDate: 1 });

// Compound index for active borrowings
BorrowRecordSchema.index({ userId: 1, status: 1 });

// Pre-save middleware to calculate due date if not provided
BorrowRecordSchema.pre('save', function(next) {
  if (!this.dueDate) {
    const borrowDate = new Date(this.borrowDate);
    this.dueDate = new Date(borrowDate.getTime() + (14 * 24 * 60 * 60 * 1000)); // 14 days
  }
  
  // Update status based on dates
  if (this.returnDate) {
    this.status = 'returned';
  } else if (this.daysOverdue > 0) {
    this.status = 'overdue';
  } else {
    this.status = 'borrowed';
  }
  
  next();
});

// Static method to find active borrowings for a user
BorrowRecordSchema.statics.findActiveByUser = function(userId: mongoose.Types.ObjectId) {
  return this.find({
    userId,
    returnDate: null,
    status: { $in: ['borrowed', 'overdue'] }
  }).populate('bookId', 'title author isbn');
};

// Static method to find overdue records
BorrowRecordSchema.statics.findOverdue = function() {
  return this.find({
    returnDate: null,
    dueDate: { $lt: new Date() }
  }).populate('userId', 'name email').populate('bookId', 'title author');
};

// Static method to find borrowings due soon (within 3 days)
BorrowRecordSchema.statics.findDueSoon = function() {
  const threeDaysFromNow = new Date();
  threeDaysFromNow.setDate(threeDaysFromNow.getDate() + 3);
  
  return this.find({
    returnDate: null,
    dueDate: { $lte: threeDaysFromNow, $gte: new Date() }
  }).populate('userId', 'name email').populate('bookId', 'title author');
};

// Instance method to renew borrowing
BorrowRecordSchema.methods.renew = function() {
  if (this.renewalCount >= 3) {
    throw new Error('Maximum renewals allowed is 3');
  }
  
  if (this.returnDate) {
    throw new Error('Cannot renew a returned book');
  }
  
  this.dueDate = new Date(this.dueDate.getTime() + (14 * 24 * 60 * 60 * 1000)); // Add 14 days
  this.renewalCount += 1;
  
  return this.save();
};

// Instance method to return book
BorrowRecordSchema.methods.returnBook = function() {
  if (this.returnDate) {
    throw new Error('Book is already returned');
  }
  
  this.returnDate = new Date();
  this.status = 'returned';
  
  // Calculate fine if overdue
  if (this.daysOverdue > 0) {
    this.fineAmount = this.daysOverdue * 0.50; // $0.50 per day overdue
  }
  
  return this.save();
};

// Instance method to mark as lost
BorrowRecordSchema.methods.markAsLost = function() {
  if (this.returnDate) {
    throw new Error('Cannot mark returned book as lost');
  }
  
  this.status = 'lost';
  this.fineAmount = 25.00; // $25 replacement fee
  
  return this.save();
};

export default mongoose.models.BorrowRecord || mongoose.model('BorrowRecord', BorrowRecordSchema);
