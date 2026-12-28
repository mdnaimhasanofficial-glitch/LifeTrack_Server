import 'dotenv/config';
import bcrypt from 'bcrypt';
import User from '../modules/user/model.js';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { ROLES } from '../utils/roles.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SALT_ROUNDS = 10;

const printUsage = () => {
  console.log('Usage: npm run create-admin -- "<Full Name>" "<email>" "<password>"');
  console.log('Password must be 8 to 72 characters long.');
};

const [rawName, rawEmail, password] = process.argv.slice(2);

if (!rawName || !rawEmail || !password) {
  printUsage();
  process.exit(1);
}

const name = rawName.trim();
const email = rawEmail.trim().toLowerCase();

if (name.length < 2 || name.length > 60) {
  console.error('Name must be between 2 and 60 characters long.');
  process.exit(1);
}

if (!EMAIL_PATTERN.test(email)) {
  console.error('Please provide a valid email address.');
  process.exit(1);
}

if (password.length < 8 || password.length > 72) {
  console.error('Password must be between 8 and 72 characters long.');
  process.exit(1);
}

const main = async () => {
  try {
    await connectDatabase();
    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
    const existing = await User.findOne({ email });

    if (existing) {
      existing.name = name;
      existing.role = ROLES.ADMIN;
      existing.isActive = true;
      existing.password = hashedPassword;
      await existing.save();
      console.log(`Existing account updated and promoted to admin: ${email}`);
    } else {
      await User.create({
        name,
        email,
        password: hashedPassword,
        role: ROLES.ADMIN,
        isActive: true,
      });
      console.log(`Admin account created: ${email}`);
    }
  } catch (error) {
    console.error(`Could not create admin account: ${error.message}`);
    process.exitCode = 1;
  } finally {
    await disconnectDatabase();
  }
};

main();
