import mongoose from 'mongoose';

const UserSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'User name is required'],
    trim: true,
    maxlength: [100, 'Name cannot be more than 100 characters']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    trim: true,
    lowercase: true,
    match: [
      /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
      'Please enter a valid email address'
    ]
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [6, 'Password must be at least 6 characters long']
  },
  role: {
    type: String,
    required: [true, 'User role is required'],
    enum: {
      values: ['member', 'librarian', 'admin'],
      message: 'Role must be either member, librarian, or admin'
    },
    default: 'member'
  },
  membershipDate: {
    type: Date,
    default: Date.now
  },
  booksBorrowed: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Book'
  }],
  phone: {
    type: String,
    trim: true,
    maxlength: [20, 'Phone number cannot be more than 20 characters']
  },
  address: {
    street: {
      type: String,
      trim: true,
      maxlength: [100, 'Street address cannot be more than 100 characters']
    },
    city: {
      type: String,
      trim: true,
      maxlength: [50, 'City cannot be more than 50 characters']
    },
    state: {
      type: String,
      trim: true,
      maxlength: [50, 'State cannot be more than 50 characters']
    },
    zipCode: {
      type: String,
      trim: true,
      maxlength: [10, 'ZIP code cannot be more than 10 characters']
    }
  },
  membershipStatus: {
    type: String,
    enum: ['active', 'suspended', 'expired'],
    default: 'active'
  },
  maxBooksAllowed: {
    type: Number,
    default: 5,
    min: [1, 'Maximum books allowed must be at least 1'],
    max: [20, 'Maximum books allowed cannot exceed 20']
  },
  fineAmount: {
    type: Number,
    default: 0,
    min: [0, 'Fine amount cannot be negative']
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for full address
UserSchema.virtual('fullAddress').get(function() {
  if (this.address) {
    const parts = [
      this.address.street,
      this.address.city,
      this.address.state,
      this.address.zipCode
    ].filter(Boolean);
    return parts.join(', ');
  }
  return '';
});

// Virtual for current borrowed books count
UserSchema.virtual('currentBorrowedCount').get(function() {
  return this.booksBorrowed ? this.booksBorrowed.length : 0;
});

// Index for better search performance
UserSchema.index({ name: 'text', email: 'text' });
UserSchema.index({ role: 1 });
UserSchema.index({ membershipStatus: 1 });

// Pre-save middleware to ensure email is lowercase
UserSchema.pre('save', function(next) {
  if (this.email) {
    this.email = this.email.toLowerCase();
  }
  next();
});

// Static method to find active members
UserSchema.statics.findActive = function() {
  return this.find({ membershipStatus: 'active' });
};

// Instance method to borrow a book
UserSchema.methods.borrowBook = function(bookId: mongoose.Types.ObjectId) {
  if (this.booksBorrowed.length >= this.maxBooksAllowed) {
    throw new Error(`Maximum books allowed (${this.maxBooksAllowed}) reached`);
  }
  
  if (this.booksBorrowed.includes(bookId)) {
    throw new Error('Book is already borrowed by this user');
  }
  
  this.booksBorrowed.push(bookId);
  return this.save();
};

// Instance method to return a book
UserSchema.methods.returnBook = function(bookId: mongoose.Types.ObjectId) {
  this.booksBorrowed = this.booksBorrowed.filter(
    id => !id.equals(bookId)
  );
  return this.save();
};

// Instance method to add fine
UserSchema.methods.addFine = function(amount: number) {
  this.fineAmount += amount;
  return this.save();
};

// Instance method to pay fine
UserSchema.methods.payFine = function(amount: number) {
  if (amount > this.fineAmount) {
    throw new Error('Payment amount exceeds fine amount');
  }
  this.fineAmount -= amount;
  return this.save();
};

export default mongoose.models.User || mongoose.model('User', UserSchema);
