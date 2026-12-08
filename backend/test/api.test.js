import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { after, before, test } from 'node:test';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import request from 'supertest';
import app from '../app.js';
import { connectDB } from '../config/db.js';
import Customer from '../models/Customer.js';
import Hub from '../models/Hub.js';
import Parcel from '../models/Parcel.js';
import { cache } from '../controllers/hubController.js';
import seedHubData from '../scripts/seedHubs.js';
import { registerNotificationListener } from '../listeners/notificationListener.js';

process.env.JWT_SECRET = 'test-only-secret-for-swiftparcel';

const databaseName = `swiftparcel_test_${randomBytes(5).toString('hex')}`;
let connected = false;

before(async () => {
  await connectDB(`mongodb://127.0.0.1:27017/${databaseName}`);
  connected = true;
  await Promise.all([Customer.init(), Hub.init(), Parcel.init()]);
  await seedHubData();
  registerNotificationListener();
});

after(async () => {
  cache.flushAll();
  if (connected) {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
});

test('auth, role authorization, hubs, parcels, validation, and cache behavior', async () => {
  const registration = await request(app).post('/api/v1/auth/register').send({
    name: 'Test Customer',
    email: 'Customer@example.test',
    password: 'parcel-password-123',
    phone: '5550100',
    role: 'agent',
  });
  assert.equal(registration.status, 201);
  assert.equal(registration.body.customer.role, 'customer');
  assert.equal('password' in registration.body.customer, false);
  const customerId = registration.body.customer.id;

  const duplicate = await request(app).post('/api/v1/auth/register').send({
    name: 'Duplicate',
    email: 'customer@example.test',
    password: 'parcel-password-123',
  });
  assert.equal(duplicate.status, 409);

  const invalidRegistration = await request(app).post('/api/v1/auth/register').send({
    name: 'Missing Password',
    email: 'missing@example.test',
    password: 'short',
  });
  assert.equal(invalidRegistration.status, 400);

  assert.equal((await request(app).post('/api/v1/auth/login').send({
    email: 'customer@example.test',
    password: 'incorrect-password',
  })).status, 401);

  const login = await request(app).post('/api/v1/auth/login').send({
    email: 'customer@example.test',
    password: 'parcel-password-123',
  });
  assert.equal(login.status, 200);
  assert.equal(login.body.customer.id, customerId);
  const customerToken = login.body.token;

  const agentPassword = await bcrypt.hash('agent-password-123', 10);
  await Customer.create({
    name: 'Test Agent',
    email: 'agent@example.test',
    password: agentPassword,
    role: 'agent',
  });
  const agentLogin = await request(app).post('/api/v1/auth/login').send({
    email: 'agent@example.test',
    password: 'agent-password-123',
  });
  assert.equal(agentLogin.status, 200);
  const agentToken = agentLogin.body.token;

  assert.equal((await request(app).get('/api/v1/parcels/my')).status, 401);
  assert.equal((await request(app).get('/api/v1/parcels/my').set('Authorization', 'Bearer invalid')).status, 401);
  const expiredToken = jwt.sign({ id: customerId, role: 'customer' }, process.env.JWT_SECRET, { expiresIn: -1 });
  assert.equal((await request(app).get('/api/v1/parcels/my').set('Authorization', `Bearer ${expiredToken}`)).status, 401);

  const firstHubList = await request(app).get('/api/v1/hubs');
  assert.equal(firstHubList.status, 200);
  assert.equal(firstHubList.headers['x-cache'], 'MISS');
  assert.equal(firstHubList.body.data.length, 3);
  assert.equal((await request(app).get('/api/v1/hubs')).headers['x-cache'], 'HIT');
  assert.equal((await request(app).patch(`/api/v1/hubs/${firstHubList.body.data[0]._id}`).set('Authorization', `Bearer ${customerToken}`).send({ isOperational: false })).status, 403);

  const operationalHub = firstHubList.body.data.find((hub) => hub.isOperational);
  const nonOperationalHub = firstHubList.body.data.find((hub) => !hub.isOperational);
  const hubUpdate = await request(app)
    .patch(`/api/v1/hubs/${operationalHub._id}`)
    .set('Authorization', `Bearer ${agentToken}`)
    .send({ isOperational: false });
  assert.equal(hubUpdate.status, 200);
  assert.equal((await request(app).get('/api/v1/hubs')).headers['x-cache'], 'MISS');
  assert.equal((await request(app).patch('/api/v1/hubs/not-an-id').set('Authorization', `Bearer ${agentToken}`).send({ isOperational: false })).status, 400);
  const bookingHub = firstHubList.body.data.find((hub) => hub._id !== operationalHub._id && hub.isOperational);
  assert.ok(bookingHub);

  const invalidParcel = await request(app).post('/api/v1/parcels')
    .set('Authorization', `Bearer ${customerToken}`)
    .send({ destinationCity: 'Surat', weightKg: 'heavy', serviceType: 'standard' });
  assert.equal(invalidParcel.status, 400);
  const stringWeightParcel = await request(app).post('/api/v1/parcels')
    .set('Authorization', `Bearer ${customerToken}`)
    .send({ originHubId: bookingHub._id, destinationCity: 'Surat', weightKg: '2', serviceType: 'standard' });
  assert.equal(stringWeightParcel.status, 400);

  const closedHubBooking = await request(app).post('/api/v1/parcels')
    .set('Authorization', `Bearer ${customerToken}`)
    .send({ originHubId: nonOperationalHub._id, destinationCity: 'Pune', weightKg: 2, serviceType: 'standard' });
  assert.equal(closedHubBooking.status, 400);

  const expressBooking = await request(app).post('/api/v1/parcels')
    .set('Authorization', `Bearer ${customerToken}`)
    .send({
      originHubId: bookingHub._id,
      destinationCity: 'Pune',
      weightKg: 2.5,
      serviceType: 'express',
      charge: 1,
    });
  assert.equal(expressBooking.status, 201);
  assert.match(expressBooking.body.data.trackingId, /^SP\d+$/);
  assert.equal(expressBooking.body.data.charge, 150);
  const expressParcelId = expressBooking.body.data._id;

  const parcelList = await request(app).get('/api/v1/parcels/my').set('Authorization', `Bearer ${customerToken}`);
  assert.equal(parcelList.status, 200);
  assert.equal(parcelList.body.data.length, 1);
  assert.equal(parcelList.body.data[0].originHubId.name, bookingHub.name);

  assert.equal((await request(app).patch(`/api/v1/parcels/${expressParcelId}/status`).set('Authorization', `Bearer ${customerToken}`).send({ status: 'in-transit' })).status, 403);
  const secondRegistration = await request(app).post('/api/v1/auth/register').send({
    name: 'Other Customer',
    email: 'other@example.test',
    password: 'other-password-123',
  });
  const otherLogin = await request(app).post('/api/v1/auth/login').send({
    email: 'other@example.test',
    password: 'other-password-123',
  });
  assert.equal((await request(app).patch(`/api/v1/parcels/${expressParcelId}/cancel`).set('Authorization', `Bearer ${otherLogin.body.token}`)).status, 403);

  const cancelled = await request(app).patch(`/api/v1/parcels/${expressParcelId}/cancel`).set('Authorization', `Bearer ${customerToken}`);
  assert.equal(cancelled.status, 200);
  assert.equal(cancelled.body.data.status, 'cancelled');
  assert.equal((await request(app).patch(`/api/v1/parcels/${expressParcelId}/cancel`).set('Authorization', `Bearer ${customerToken}`)).status, 400);
  assert.equal((await request(app).patch('/api/v1/parcels/not-an-id/cancel').set('Authorization', `Bearer ${customerToken}`)).status, 400);
  assert.equal(secondRegistration.status, 201);

  const standardBooking = await request(app).post('/api/v1/parcels')
    .set('Authorization', `Bearer ${customerToken}`)
    .send({ originHubId: bookingHub._id, destinationCity: 'Surat', weightKg: 1, serviceType: 'standard' });
  assert.equal(standardBooking.status, 201);
  assert.equal(standardBooking.body.data.charge, 70);
  const parcelId = standardBooking.body.data._id;

  assert.equal((await request(app).patch(`/api/v1/parcels/${parcelId}/status`).set('Authorization', `Bearer ${agentToken}`).send({ status: 'out-for-delivery' })).status, 400);
  assert.equal((await request(app).patch(`/api/v1/parcels/${parcelId}/status`).set('Authorization', `Bearer ${agentToken}`).send({ status: 'in-transit' })).status, 200);
  assert.equal((await request(app).patch(`/api/v1/parcels/${parcelId}/status`).set('Authorization', `Bearer ${agentToken}`).send({ status: 'booked' })).status, 400);
  assert.equal((await request(app).patch(`/api/v1/parcels/${parcelId}/status`).set('Authorization', `Bearer ${agentToken}`).send({ status: 'out-for-delivery' })).status, 200);
  assert.equal((await request(app).patch(`/api/v1/parcels/${parcelId}/status`).set('Authorization', `Bearer ${agentToken}`).send({ status: 'delivered' })).status, 200);
  assert.equal((await request(app).patch(`/api/v1/parcels/${parcelId}/status`).set('Authorization', `Bearer ${agentToken}`).send({ status: 'in-transit' })).status, 400);
  assert.equal((await request(app).patch(`/api/v1/parcels/${parcelId}/cancel`).set('Authorization', `Bearer ${customerToken}`)).status, 400);

  await assert.rejects(
    Hub.create({ name: 'Invalid Hub', city: 'Nowhere', pincode: '123' }),
    (error) => error.name === 'ValidationError',
  );
  assert.equal((await request(app).get('/api/v1/not-a-route')).status, 404);
  await new Promise((resolve) => setTimeout(resolve, 2100));
});
