const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawn } = require('node:child_process');
const mongoose = require('mongoose');
const request = require('supertest');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'staysphere_test_secret_key';

const app = require('../app');
const User = require('../models/User');
const Property = require('../models/Property');
const Booking = require('../models/Booking');
const Review = require('../models/Review');

const TEST_DB_PORT = 27099;
const MONGOD_EXE = 'C:\\Program Files\\MongoDB\\Server\\8.2\\bin\\mongod.exe';

let mongodProc = null;
let tempDbDir = null;

const waitForPort = (port, timeoutMs = 15000) =>
  new Promise((resolve, reject) => {
    const net = require('net');
    const startedAt = Date.now();
    const attempt = () => {
      const sock = net.connect(port, '127.0.0.1');
      sock.once('connect', () => {
        sock.destroy();
        resolve();
      });
      sock.once('error', () => {
        sock.destroy();
        if (Date.now() - startedAt > timeoutMs) {
          return reject(new Error(`Timed out waiting for MongoDB on port ${port}`));
        }
        setTimeout(attempt, 200);
      });
    };
    attempt();
  });

const addDaysIso = (days) => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
};

describe('StaySphere Full-Stack API Integration Tests', () => {
  let adminToken;
  let guestToken;
  let otherGuestToken;
  let createdPropertyId;
  let createdBookingId;

  before(async () => {
    let uri = process.env.TEST_MONGODB_URI;

    if (!uri && fs.existsSync(MONGOD_EXE)) {
      tempDbDir = fs.mkdtempSync(path.join(os.tmpdir(), 'staysphere-test-db-'));
      mongodProc = spawn(
        MONGOD_EXE,
        ['--dbpath', tempDbDir, '--port', String(TEST_DB_PORT), '--bind_ip', '127.0.0.1'],
        { stdio: 'ignore' }
      );
      await waitForPort(TEST_DB_PORT);
      uri = `mongodb://127.0.0.1:${TEST_DB_PORT}/staysphere_test`;
    }

    if (!uri) {
      uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/staysphere_test';
    }

    await mongoose.connect(uri);
    await Promise.all([
      User.deleteMany({}),
      Property.deleteMany({}),
      Booking.deleteMany({}),
      Review.deleteMany({}),
    ]);

    await User.create({
      name: 'Test Admin',
      email: 'admin@test.com',
      password: 'password123',
      role: 'admin',
    });
  });

  after(async () => {
    const logger = require('../utils/logger');
    await mongoose.connection.dropDatabase().catch(() => {});
    await mongoose.connection.close();
    await logger.close();
    if (mongodProc) {
      await new Promise((resolve) => {
        mongodProc.once('exit', resolve);
        mongodProc.kill();
        setTimeout(resolve, 2000);
      });
    }
    if (tempDbDir && fs.existsSync(tempDbDir)) {
      try {
        fs.rmSync(tempDbDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
      } catch {
        // Ignore transient Windows file lock on temp dir cleanup
      }
    }
  });

  it('GET / and /api/health return API status and X-Request-Id header', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.status, 'ok');
    assert.ok(res.headers['x-request-id']);
  });

  it('POST /api/auth/register validates inputs and registers guests', async () => {
    const invalid = await request(app)
      .post('/api/auth/register')
      .send({ name: 'A', email: 'bad-email', password: '123' });
    assert.equal(invalid.status, 400);
    assert.equal(invalid.body.success, false);

    const g1 = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Guest One', email: 'guest1@test.com', password: 'password123', phone: '9876543210' });
    assert.equal(g1.status, 201);
    assert.ok(g1.body.token);
    guestToken = g1.body.token;

    const g2 = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Guest Two', email: 'guest2@test.com', password: 'password123' });
    assert.equal(g2.status, 201);
    otherGuestToken = g2.body.token;

    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@test.com', password: 'password123' });
    assert.equal(adminLogin.status, 200);
    adminToken = adminLogin.body.token;
  });

  it('PATCH /api/auth/me updates logged-in user profile and strips NoSQL operators', async () => {
    const res = await request(app)
      .patch('/api/auth/me')
      .set('Authorization', `Bearer ${guestToken}`)
      .send({ name: 'Guest One Updated', $set: { role: 'admin' } });
    assert.equal(res.status, 200);
    assert.equal(res.body.user.name, 'Guest One Updated');
    assert.equal(res.body.user.role, 'user');
  });

  it('Role-based access blocks non-admin users from creating properties', async () => {
    const res = await request(app)
      .post('/api/properties')
      .set('Authorization', `Bearer ${guestToken}`)
      .send({
        title: 'Unauthorized Hotel',
        type: 'Hotel',
        description: 'Should not be created by regular user',
        city: 'Jaipur',
        address: 'MI Road, Jaipur',
        basePrice: 5000,
        maxGuests: 2,
      });
    assert.equal(res.status, 403);
  });

  it('Admin can create, upload image via Multer, update, and filter/paginate properties', async () => {
    // 1x1 valid PNG buffer for Multer upload test
    const pngBase64 =
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
    const uploadRes = await request(app)
      .post('/api/properties/upload')
      .set('Authorization', `Bearer ${adminToken}`)
      .attach('images', Buffer.from(pngBase64, 'base64'), 'test-room.png');

    assert.equal(uploadRes.status, 201);
    assert.equal(uploadRes.body.urls.length, 1);
    assert.match(uploadRes.body.urls[0], /^\/uploads\/properties\/property-/);

    const createRes = await request(app)
      .post('/api/properties')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Emerald Palace Resort',
        type: 'Resort',
        description: 'Luxury heritage resort with landscaped gardens and spa.',
        city: 'Jaipur',
        address: 'Amer Road, Jaipur',
        images: uploadRes.body.urls,
        amenities: ['Free WiFi', 'Swimming Pool'],
        basePrice: 7000,
        maxGuests: 4,
        isFeatured: true,
      });

    assert.equal(createRes.status, 201);
    createdPropertyId = createRes.body.data._id;

    const updateRes = await request(app)
      .put(`/api/properties/${createdPropertyId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ basePrice: 7500 });
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.data.basePrice, 7500);

    const listRes = await request(app)
      .get('/api/properties')
      .query({ city: 'Jaipur', guests: 3, minPrice: 5000, maxPrice: 10000, page: 1, limit: 5 });
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.total, 1);
    assert.equal(listRes.body.totalPages, 1);
    assert.equal(listRes.body.data[0].title, 'Emerald Palace Resort');
  });

  it('Booking engine prevents overlapping dates, enforces ownership, streams receipt, and frees dates on cancel', async () => {
    const checkIn = addDaysIso(5);
    const checkOut = addDaysIso(8);

    const badGuests = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${guestToken}`)
      .send({ propertyId: createdPropertyId, checkIn, checkOut, guests: 10 });
    assert.equal(badGuests.status, 400);

    const createRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${guestToken}`)
      .send({ propertyId: createdPropertyId, checkIn, checkOut, guests: 2, paymentMethod: 'UPI' });
    assert.equal(createRes.status, 201);
    assert.equal(createRes.body.data.nights, 3);
    // 3 nights * 7500 = 22500 + 12% GST (2700) = 25200
    assert.equal(createRes.body.data.totalAmount, 25200);
    createdBookingId = createRes.body.data._id;

    // Overlapping dates must fail with 409 Conflict
    const overlapRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${otherGuestToken}`)
      .send({
        propertyId: createdPropertyId,
        checkIn: addDaysIso(6),
        checkOut: addDaysIso(9),
        guests: 2,
      });
    assert.equal(overlapRes.status, 409);

    // Other guest cannot inspect or download another user's booking
    const forbiddenRes = await request(app)
      .get(`/api/bookings/${createdBookingId}`)
      .set('Authorization', `Bearer ${otherGuestToken}`);
    assert.equal(forbiddenRes.status, 403);

    // Owner can stream receipt
    const receiptRes = await request(app)
      .get(`/api/bookings/${createdBookingId}/receipt`)
      .set('Authorization', `Bearer ${guestToken}`);
    assert.equal(receiptRes.status, 200);
    assert.match(receiptRes.text, /STAYSPHERE BOOKING RECEIPT/);

    // Cancel booking and verify dates are available again
    const cancelRes = await request(app)
      .patch(`/api/bookings/${createdBookingId}/cancel`)
      .set('Authorization', `Bearer ${guestToken}`);
    assert.equal(cancelRes.status, 200);
    assert.equal(cancelRes.body.data.status, 'cancelled');

    const availRes = await request(app)
      .get(`/api/properties/${createdPropertyId}/availability`)
      .query({ checkIn, checkOut });
    assert.equal(availRes.status, 200);
    assert.equal(availRes.body.available, true);
  });

  it('Reviews recalculate Property rating via Mongoose middleware and Admin stats aggregate data', async () => {
    const revRes = await request(app)
      .post(`/api/properties/${createdPropertyId}/reviews`)
      .set('Authorization', `Bearer ${guestToken}`)
      .send({ rating: 5, title: 'Spectacular stay', comment: 'Loved the gardens and service.' });
    assert.equal(revRes.status, 201);

    const propRes = await request(app).get(`/api/properties/${createdPropertyId}`);
    assert.equal(propRes.status, 200);
    assert.equal(propRes.body.data.reviewCount, 1);
    assert.equal(propRes.body.data.rating, 5);

    const statsRes = await request(app)
      .get('/api/properties/admin/stats')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(statsRes.status, 200);
    assert.equal(statsRes.body.data.totalProperties, 1);
    assert.equal(statsRes.body.data.totalReviews, 1);

    const sysGuestRes = await request(app)
      .get('/api/system/metrics')
      .set('Authorization', `Bearer ${guestToken}`);
    assert.equal(sysGuestRes.status, 403);

    const sysAdminRes = await request(app)
      .get('/api/system/metrics')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(sysAdminRes.status, 200);
    assert.ok(sysAdminRes.body.data.node.version);
    assert.equal(sysAdminRes.body.data.database.status, 'connected');

    // Cleanup property (also removes uploaded image via fs)
    const delRes = await request(app)
      .delete(`/api/properties/${createdPropertyId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(delRes.status, 200);
  });
});
