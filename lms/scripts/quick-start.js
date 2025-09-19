import { execSync } from 'child_process';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

console.log('🚀 LMS Quick Start Script');
console.log('==========================\n');

async function runCommand(command, description) {
  try {
    console.log(`📋 ${description}...`);
    execSync(command, { stdio: 'inherit', cwd: join(__dirname, '..') });
    console.log(`✅ ${description} completed successfully!\n`);
    return true;
  } catch (error) {
    console.error(`❌ ${description} failed:`, error.message);
    return false;
  }
}

async function quickStart() {
  console.log('🎯 Starting LMS setup process...\n');
  
  // Step 1: Check if .env.local exists
  const envPath = join(__dirname, '..', '.env.local');
  if (!fs.existsSync(envPath)) {
    console.log('❌ .env.local file not found!');
    console.log('\n📝 Please create a .env.local file in your project root with:');
    console.log('\nMONGODB_URI=mongodb://localhost:27017/lms');
    console.log('JWT_SECRET=your-super-secret-jwt-key-here');
    console.log('NODE_ENV=development');
    console.log('NEXT_PUBLIC_API_URL=http://localhost:3000/api');
    
    console.log('\n💡 For MongoDB Atlas, use:');
    console.log('MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/lms?retryWrites=true&w=majority');
    
    console.log('\n⏳ After creating the file, run this script again.');
    process.exit(1);
  }
  
  console.log('✅ .env.local file found\n');
  
  // Step 2: Test database connection
  const connectionTest = await runCommand('npm run test-db', 'Testing MongoDB connection');
  if (!connectionTest) {
    console.log('❌ Database connection failed. Please check your MongoDB setup.');
    console.log('💡 Make sure MongoDB is running and your connection string is correct.');
    process.exit(1);
  }
  
  // Step 3: Seed the database
  const seeding = await runCommand('npm run seed', 'Seeding database with sample data');
  if (!seeding) {
    console.log('❌ Database seeding failed. Please check the error above.');
    process.exit(1);
  }
  
  // Step 4: Start the development server
  console.log('🎉 Setup completed successfully!');
  console.log('\n📋 Next steps:');
  console.log('1. Your database is now populated with sample data');
  console.log('2. Starting development server...');
  console.log('3. Open http://localhost:3000 in your browser');
  console.log('\n🚀 Your LMS is ready to go!');
  
  // Start the dev server
  console.log('\n🔄 Starting development server...');
  try {
    execSync('npm run dev', { stdio: 'inherit', cwd: join(__dirname, '..') });
  } catch (error) {
    console.log('\n✅ Development server stopped.');
  }
}

// Run the quick start
quickStart().catch(console.error);
