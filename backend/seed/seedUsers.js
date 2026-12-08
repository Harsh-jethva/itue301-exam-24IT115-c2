require('dotenv').config();
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Customer = require('../models/Customer');

const DEFAULT_USERS = [
  {
    name: 'SwiftParcel Admin',
    email: 'admin@swiftparcel.com',
    password: 'AdminPassword@123',
    phone: '9876543210',
    role: 'admin',
  },
  {
    name: 'SwiftParcel Agent',
    email: 'agent@swiftparcel.com',
    password: 'AgentPassword@123',
    phone: '9876543211',
    role: 'agent',
  },
];

async function seedUsers() {
  try {
    await connectDB();

    for (const user of DEFAULT_USERS) {
      const existing = await Customer.findOne({ email: user.email });
      if (existing) {
        console.log(`Already exists: ${user.email} (role: ${existing.role})`);
        continue;
      }

      const hashedPassword = await bcrypt.hash(user.password, 10);
      await Customer.create({
        name: user.name,
        email: user.email,
        password: hashedPassword,
        phone: user.phone,
        role: user.role,
      });
      console.log(`Created ${user.role}: ${user.email}`);
    }
  } catch (err) {
    console.error('Error seeding users:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedUsers();
