import mongoose from 'mongoose';

const BookSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Book title is required'],
    trim: true,
    maxlength: [200, 'Title cannot be more than 200 characters']
  },
  author: {
    type: String,
    required: [true, 'Author name is required'],
    trim: true,
    maxlength: [100, 'Author name cannot be more than 100 characters']
  },
  isbn: {
    type: String,
    unique: true,
    sparse: true,
    trim: true,
    maxlength: [20, 'ISBN cannot be more than 20 characters']
  },
  publishedYear: {
    type: Number,
    min: [1000, 'Published year must be at least 1000'],
    max: [new Date().getFullYear() + 1, 'Published year cannot be in the future']
  },
  genre: {
    type: String,
    required: [true, 'Genre is required'],
    trim: true,
    enum: {
      values: [
        'Fiction', 'Non-Fiction', 'Science', 'History', 'Biography', 
        'Technology', 'Philosophy', 'Poetry', 'Mystery', 'Romance',
        'Fantasy', 'Science Fiction', 'Horror', 'Comedy', 'Drama'
      ],
      message: 'Please select a valid genre'
    }
  },
  totalCopies: {
    type: Number,
    required: [true, 'Total copies is required'],
    min: [1, 'Total copies must be at least 1'],
    max: [1000, 'Total copies cannot exceed 1000']
  },
  availableCopies: {
    type: Number,
    required: [true, 'Available copies is required'],
    min: [0, 'Available copies cannot be negative'],
    default: function() {
      return this.totalCopies;
    }
  },
  description: {
    type: String,
    maxlength: [1000, 'Description cannot be more than 1000 characters']
  },
  coverImage: {
    type: String,
    default: null
  },
  location: {
    type: String,
    trim: true,
    maxlength: [100, 'Location cannot be more than 100 characters']
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for borrowed copies
BookSchema.virtual('borrowedCopies').get(function() {
  return this.totalCopies - this.availableCopies;
});

// Index for better search performance
BookSchema.index({ title: 'text', author: 'text', genre: 'text' });
BookSchema.index({ availableCopies: 1 });

// Pre-save middleware to ensure available copies don't exceed total copies
BookSchema.pre('save', function(next) {
  if (this.availableCopies > this.totalCopies) {
    this.availableCopies = this.totalCopies;
  }
  next();
});

// Static method to find available books
BookSchema.statics.findAvailable = function() {
  return this.find({ availableCopies: { $gt: 0 } });
};

// Instance method to borrow a copy
BookSchema.methods.borrowCopy = function() {
  if (this.availableCopies > 0) {
    this.availableCopies -= 1;
    return this.save();
  }
  throw new Error('No copies available for borrowing');
};

// Instance method to return a copy
BookSchema.methods.returnCopy = function() {
  if (this.availableCopies < this.totalCopies) {
    this.availableCopies += 1;
    return this.save();
  }
  throw new Error('All copies are already available');
};

export default mongoose.models.Book || mongoose.model('Book', BookSchema);
