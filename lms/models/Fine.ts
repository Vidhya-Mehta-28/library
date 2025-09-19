import mongoose from 'mongoose';

const FineSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User is required']
  },
  borrowRecord: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'BorrowRecord',
    required: [true, 'Borrow record is required']
  },
  amount: {
    type: Number,
    required: [true, 'Fine amount is required'],
    min: [0, 'Fine amount cannot be negative']
  },
  reason: {
    type: String,
    required: [true, 'Fine reason is required'],
    trim: true,
    maxlength: [500, 'Reason cannot be more than 500 characters']
  },
  status: {
    type: String,
    enum: ['pending', 'paid'],
    default: 'pending'
  },
  paidAt: {
    type: Date
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Index for better performance
FineSchema.index({ user: 1, status: 1 });
FineSchema.index({ borrowRecord: 1 });
FineSchema.index({ status: 1 });

// Virtual for formatted amount
FineSchema.virtual('formattedAmount').get(function() {
  return `$${this.amount.toFixed(2)}`;
});

// Instance method to mark as paid
FineSchema.methods.markAsPaid = function() {
  this.status = 'paid';
  this.paidAt = new Date();
  return this.save();
};

// Static method to get total pending fines for a user
FineSchema.statics.getTotalPendingFines = function(userId: mongoose.Types.ObjectId) {
  return this.aggregate([
    { $match: { user: userId, status: 'pending' } },
    { $group: { _id: null, total: { $sum: '$amount' } } }
  ]);
};

export default mongoose.models.Fine || mongoose.model('Fine', FineSchema);