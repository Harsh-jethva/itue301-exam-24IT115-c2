const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

process.env.JWT_SECRET = 'test_secret_key';

const app = require('../app');
const Customer = require('../models/Customer');
const Hub = require('../models/Hub');
const Parcel = require('../models/Parcel');
const { cache, HUBS_CACHE_KEY } = require('../utils/cache');
const parcelEvents = require('../events/parcelEvents');

// Helper to start app on an ephemeral port
function startTestServer() {
  return new Promise((resolve) => {
    const server = app.listen(0, () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

test('Mongoose schema validations: Customer, Hub, Parcel', async () => {
  const invalidHub = new Hub({ name: 'Test Hub', city: 'Anand', pincode: '1234' });
  const hubErr = invalidHub.validateSync();
  assert.ok(hubErr.errors.pincode, 'Hub pincode must match 6-digit pattern');

  const invalidParcel = new Parcel({
    trackingId: 'SP123',
    customerId: new mongoose.Types.ObjectId(),
    originHubId: new mongoose.Types.ObjectId(),
    destinationCity: 'Surat',
    weightKg: 35, // exceeds max 30
    serviceType: 'overnight', // invalid enum
  });
  const parcelErr = invalidParcel.validateSync();
  assert.ok(parcelErr.errors.weightKg, 'Parcel weightKg > 30 should fail validation');
  assert.ok(parcelErr.errors.serviceType, 'Parcel serviceType invalid enum should fail');

  const validCustomer = new Customer({
    name: 'Nehang',
    email: 'NEHANG@EXAMPLE.COM',
    password: 'hashedpassword123',
  });
  assert.equal(validCustomer.validateSync(), undefined);
  assert.equal(validCustomer.email, 'nehang@example.com');
  assert.equal(validCustomer.role, 'customer');
});

test('AuthGuard, Authorize, ValidateParcel, 404 & ErrorHandler', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    // 1. Unknown route -> 404 structured JSON
    const res404 = await fetch(`${baseUrl}/api/v1/unknown-route`);
    assert.equal(res404.status, 404);
    const body404 = await res404.json();
    assert.equal(body404.success, false);
    assert.ok(body404.message);

    // 2. Missing token -> 401
    const res401 = await fetch(`${baseUrl}/api/v1/parcels/my`);
    assert.equal(res401.status, 401);

    // 3. Wrong role (customer hitting agent route) -> 403
    const customerToken = jwt.sign({ id: '65f000000000000000000001', role: 'customer' }, process.env.JWT_SECRET);
    const res403 = await fetch(`${baseUrl}/api/v1/hubs/65f000000000000000000002`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    assert.equal(res403.status, 403);

    // 4. validateParcel rejects invalid body with 400 before DB call
    const res400 = await fetch(`${baseUrl}/api/v1/parcels`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`,
      },
      body: JSON.stringify({
        originHubId: '65f000000000000000000002',
        destinationCity: '',
        weightKg: 'abc',
      }),
    });
    assert.equal(res400.status, 400);
    const body400 = await res400.json();
    assert.equal(body400.success, false);
  } finally {
    server.close();
  }
});

test('Hub caching (MISS -> HIT -> invalidation on PATCH -> MISS)', async () => {
  const originalFind = Hub.find;
  const originalFindById = Hub.findById;

  const mockHubDoc = {
    _id: '65f000000000000000000010',
    name: 'Anand Central Hub',
    city: 'Anand',
    pincode: '388001',
    isOperational: true,
    async save() {
      return this;
    },
  };

  Hub.find = () => ({
    sort: () => ({
      lean: async () => [mockHubDoc],
    }),
  });
  Hub.findById = async (id) => (id === mockHubDoc._id ? mockHubDoc : null);

  cache.del(HUBS_CACHE_KEY);
  const { server, baseUrl } = await startTestServer();
  try {
    const res1 = await fetch(`${baseUrl}/api/v1/hubs`);
    assert.equal(res1.status, 200);
    assert.equal(res1.headers.get('x-cache'), 'MISS');

    const res2 = await fetch(`${baseUrl}/api/v1/hubs`);
    assert.equal(res2.status, 200);
    assert.equal(res2.headers.get('x-cache'), 'HIT');

    const agentToken = jwt.sign({ id: '65f000000000000000000099', role: 'agent' }, process.env.JWT_SECRET);
    const patchRes = await fetch(`${baseUrl}/api/v1/hubs/${mockHubDoc._id}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${agentToken}` },
    });
    assert.equal(patchRes.status, 200);
    const patchBody = await patchRes.json();
    assert.equal(patchBody.data.isOperational, false);

    const res3 = await fetch(`${baseUrl}/api/v1/hubs`);
    assert.equal(res3.status, 200);
    assert.equal(res3.headers.get('x-cache'), 'MISS');
  } finally {
    Hub.find = originalFind;
    Hub.findById = originalFindById;
    cache.del(HUBS_CACHE_KEY);
    server.close();
  }
});

test('Parcel booking charge rule, event emission, cancel & status transitions', async () => {
  const originalHubFindById = Hub.findById;
  const originalParcelCreate = Parcel.create;
  const originalParcelFindById = Parcel.findById;
  const originalCustomerFindById = Customer.findById;

  const ownerId = '65f000000000000000000001';
  const otherId = '65f000000000000000000002';
  const hubId = '65f000000000000000000010';
  const parcelId = '65f000000000000000000020';

  let savedParcel = null;
  let emittedPayload = null;
  const listener = (payload) => {
    emittedPayload = payload;
  };
  parcelEvents.on('parcel-booked', listener);

  Hub.findById = async () => ({ _id: hubId, isOperational: true });
  Customer.findById = () => ({
    select: () => ({
      lean: async () => ({ email: 'customer@example.com' }),
    }),
  });
  Parcel.create = async (doc) => {
    savedParcel = {
      _id: parcelId,
      ...doc,
      customerId: { toString: () => doc.customerId },
      async save() {
        return this;
      },
    };
    return savedParcel;
  };
  Parcel.findById = async (id) => (id === parcelId ? savedParcel : null);

  const { server, baseUrl } = await startTestServer();
  try {
    const customerToken = jwt.sign({ id: ownerId, role: 'customer' }, process.env.JWT_SECRET);
    const otherToken = jwt.sign({ id: otherId, role: 'customer' }, process.env.JWT_SECRET);
    const agentToken = jwt.sign({ id: '65f000000000000000000099', role: 'agent' }, process.env.JWT_SECRET);

    // Book 2 kg express -> (50 + 20*2) * 1.5 = 135, ignoring client-sent charge=1
    const bookRes = await fetch(`${baseUrl}/api/v1/parcels`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`,
      },
      body: JSON.stringify({
        originHubId: hubId,
        destinationCity: 'Mumbai',
        weightKg: 2,
        serviceType: 'express',
        charge: 1,
      }),
    });
    assert.equal(bookRes.status, 201);
    const bookBody = await bookRes.json();
    assert.equal(bookBody.data.charge, 135);
    assert.equal(bookBody.data.status, 'booked');
    assert.ok(bookBody.data.trackingId.startsWith('SP'));
    assert.equal(emittedPayload.trackingId, bookBody.data.trackingId);
    assert.equal(emittedPayload.destinationCity, 'Mumbai');

    // Non-owner cancel -> 403
    const forbidCancel = await fetch(`${baseUrl}/api/v1/parcels/${parcelId}/cancel`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${otherToken}` },
    });
    assert.equal(forbidCancel.status, 403);

    // Skipping status booked -> delivered -> 400
    const skipStatus = await fetch(`${baseUrl}/api/v1/parcels/${parcelId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${agentToken}`,
      },
      body: JSON.stringify({ status: 'delivered' }),
    });
    assert.equal(skipStatus.status, 400);

    // Valid forward move booked -> in-transit -> 200
    const nextStatus = await fetch(`${baseUrl}/api/v1/parcels/${parcelId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${agentToken}`,
      },
      body: JSON.stringify({ status: 'in-transit' }),
    });
    assert.equal(nextStatus.status, 200);
    const nextBody = await nextStatus.json();
    assert.equal(nextBody.data.status, 'in-transit');

    // Owner cannot cancel once in-transit -> 400
    const lateCancel = await fetch(`${baseUrl}/api/v1/parcels/${parcelId}/cancel`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    assert.equal(lateCancel.status, 400);
  } finally {
    parcelEvents.off('parcel-booked', listener);
    Hub.findById = originalHubFindById;
    Parcel.create = originalParcelCreate;
    Parcel.findById = originalParcelFindById;
    Customer.findById = originalCustomerFindById;
    server.close();
  }
});
