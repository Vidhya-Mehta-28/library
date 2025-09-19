import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

console.log('🚀 LMS MongoDB Setup Assistant');
console.log('===============================\n');

// Check if .env.local exists
const envPath = path.join(__dirname, '..', '.env.local');
if (!fs.existsSync(envPath)) {
  console.log('❌ .env.local file not found!');
  console.log('\n📝 Please create a .env.local file in your project root with:');
  console.log('\nMONGODB_URI=mongodb://localhost:27017/lms');
  console.log('JWT_SECRET=your-super-secret-jwt-key-here');
  console.log('NODE_ENV=development');
  console.log('NEXT_PUBLIC_API_URL=http://localhost:3000/api');
  
  console.log('\n💡 For MongoDB Atlas, use:');
  console.log('MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/lms?retryWrites=true&w=majority');
  
  process.exit(1);
}

console.log('✅ .env.local file found');

// Check if MongoDB is accessible
console.log('\n🔌 Testing MongoDB connection...');
try {
  const { MongoClient } = await import('mongodb');
  const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/lms';
  
  const client = new MongoClient(mongoUri);
  await client.connect();
  console.log('✅ MongoDB connection successful!');
  
  const db = client.db();
  const collections = await db.listCollections().toArray();
  console.log(`📚 Database '${db.databaseName}' has ${collections.length} collections`);
  
  await client.close();
  
} catch (error) {
  console.log('❌ MongoDB connection failed!');
  console.log('\n💡 Troubleshooting steps:');
  console.log('1. Make sure MongoDB is running');
  console.log('2. Check your connection string in .env.local');
  console.log('3. Verify network connectivity');
  
  if (error.message.includes('ECONNREFUSED')) {
    console.log('\n🔧 For local MongoDB:');
    console.log('   - Windows: Check if MongoDB service is running');
    console.log('   - macOS: brew services start mongodb-community');
    console.log('   - Linux: sudo systemctl start mongod');
  }
  
  if (error.message.includes('authentication')) {
    console.log('\n🔐 Authentication issue:');
    console.log('   - Check username/password in connection string');
    console.log('   - Verify user has proper permissions');
  }
  
  process.exit(1);
}

console.log('\n🎉 Setup completed successfully!');
console.log('\n📋 Next steps:');
console.log('1. Run: npm run seed (to populate database with sample data)');
console.log('2. Run: npm run dev (to start your application)');
console.log('3. Open http://localhost:3000 in your browser');
console.log('\n🚀 Your LMS is ready to go!');
