import mongoose from 'mongoose';
import dotenv from 'dotenv';

// Configure dotenv to load .env.local
dotenv.config({ path: '.env.local' });

async function testConnection() {
  try {
    console.log('🔌 Testing MongoDB connection...');
    
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/lms';
    console.log(`📡 Connecting to: ${mongoUri.replace(/\/\/.*@/, '//***:***@')}`);
    
    await mongoose.connect(mongoUri);
    console.log('✅ MongoDB connection successful!');
    
    // Test basic operations
    console.log('\n🧪 Testing basic operations...');
    
    // Test database creation
    const db = mongoose.connection.db;
    const collections = await db.listCollections().toArray();
    console.log(`📚 Database '${db.databaseName}' has ${collections.length} collections`);
    
    // Test collection creation
    const testCollection = db.collection('test');
    await testCollection.insertOne({ test: 'data', timestamp: new Date() });
    console.log('✏️  Test document inserted successfully');
    
    // Test document retrieval
    const testDoc = await testCollection.findOne({ test: 'data' });
    console.log('📖 Test document retrieved successfully');
    
    // Clean up test data
    await testCollection.deleteOne({ test: 'data' });
    console.log('🧹 Test data cleaned up');
    
    console.log('\n🎉 All tests passed! Your MongoDB connection is working perfectly.');
    
  } catch (error) {
    console.error('❌ MongoDB connection test failed:', error.message);
    
    if (error.name === 'MongoServerSelectionError') {
      console.log('\n💡 Troubleshooting tips:');
      console.log('1. Make sure MongoDB is running');
      console.log('2. Check your connection string in .env.local');
      console.log('3. Verify network connectivity');
      console.log('4. Check MongoDB service status');
    } else if (error.name === 'MongoParseError') {
      console.log('\n💡 Connection string format issue:');
      console.log('1. Check your MONGODB_URI format');
      console.log('2. Ensure no extra spaces or characters');
      console.log('3. Verify username/password if using authentication');
    }
    
    process.exit(1);
  } finally {
    await mongoose.connection.close();
    console.log('🔌 Connection closed');
  }
}

// Run the test
testConnection();
