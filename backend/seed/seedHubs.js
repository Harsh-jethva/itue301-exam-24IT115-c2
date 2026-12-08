require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Hub = require('../models/Hub');

const SAMPLE_HUBS = [
  {
    name: 'Anand Central Hub',
    city: 'Anand',
    pincode: '388001',
    isOperational: true,
  },
  {
    name: 'Ahmedabad West Hub',
    city: 'Ahmedabad',
    pincode: '380015',
    isOperational: true,
  },
  {
    name: 'Vadodara East Hub',
    city: 'Vadodara',
    pincode: '390001',
    isOperational: true,
  },
  {
    name: 'Surat South Hub (Maintenance)',
    city: 'Surat',
    pincode: '395003',
    isOperational: false,
  },
];

async function seedHubs() {
  try {
    await connectDB();
    console.log('Connected to MongoDB for seeding hubs...');

    await Hub.deleteMany({});
    const inserted = await Hub.insertMany(SAMPLE_HUBS);

    console.log(`Seeded ${inserted.length} hubs successfully:`);
    inserted.forEach((hub) => {
      console.log(`- ${hub.name} (${hub.city}, ${hub.pincode}) | Operational: ${hub.isOperational}`);
    });
  } catch (err) {
    console.error('Error seeding hubs:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedHubs();
