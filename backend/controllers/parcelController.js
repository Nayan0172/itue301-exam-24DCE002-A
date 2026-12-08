import { randomInt } from 'node:crypto';
import Customer from '../models/Customer.js';
import Hub from '../models/Hub.js';
import Parcel from '../models/Parcel.js';
import parcelEvents from '../events/parcelEvents.js';

const deliveryStatuses = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

function calculateCharge(weightKg, serviceType) {
  const standardCharge = 50 + (20 * weightKg);
  return Math.round(serviceType === 'express' ? standardCharge * 1.5 : standardCharge);
}

function createTrackingId() {
  return `SP${Date.now()}${randomInt(100000, 1000000)}`;
}

export async function bookParcel(req, res) {
  const { originHubId, destinationCity, weightKg, serviceType } = req.parcelInput;
  const hub = await Hub.findById(originHubId);
  if (!hub || !hub.isOperational) {
    return res.status(400).json({ success: false, message: 'Origin hub does not exist or is not operational.' });
  }

  const customer = await Customer.findById(req.user.id).select('email');
  if (!customer) {
    return res.status(401).json({ success: false, message: 'Customer account is no longer available.' });
  }
  const parcel = await Parcel.create({
    trackingId: createTrackingId(),
    customerId: req.user.id,
    originHubId: hub._id,
    destinationCity,
    weightKg,
    serviceType,
    charge: calculateCharge(weightKg, serviceType),
  });
  const populatedParcel = await parcel.populate('originHubId', 'name city');

  parcelEvents.emit('parcel-booked', {
    trackingId: parcel.trackingId,
    destinationCity: parcel.destinationCity,
    email: customer.email,
  });
  return res.status(201).json({ success: true, data: populatedParcel });
}

export async function getMyParcels(req, res) {
  const parcels = await Parcel.find({ customerId: req.user.id })
    .sort({ createdAt: -1 })
    .populate('originHubId', 'name city');
  return res.status(200).json({ success: true, data: parcels });
}

export async function cancelMyParcel(req, res) {
  const parcel = await Parcel.findById(req.params.id);
  if (!parcel) {
    return res.status(404).json({ success: false, message: 'Parcel not found.' });
  }
  if (parcel.customerId.toString() !== req.user.id) {
    return res.status(403).json({ success: false, message: 'You can only cancel your own parcels.' });
  }
  if (parcel.status !== 'booked') {
    return res.status(400).json({ success: false, message: 'Only booked parcels can be cancelled.' });
  }

  parcel.status = 'cancelled';
  await parcel.save();
  await parcel.populate('originHubId', 'name city');
  return res.status(200).json({ success: true, data: parcel });
}

export async function updateParcelStatus(req, res) {
  const { status } = req.body || {};
  if (!deliveryStatuses.includes(status)) {
    return res.status(400).json({ success: false, message: 'The requested parcel status is invalid.' });
  }

  const parcel = await Parcel.findById(req.params.id);
  if (!parcel) {
    return res.status(404).json({ success: false, message: 'Parcel not found.' });
  }
  const currentIndex = deliveryStatuses.indexOf(parcel.status);
  const nextIndex = deliveryStatuses.indexOf(status);
  if (currentIndex < 0 || nextIndex !== currentIndex + 1) {
    return res.status(400).json({ success: false, message: 'Parcel status must move forward by exactly one step.' });
  }

  parcel.status = status;
  await parcel.save();
  await parcel.populate('originHubId', 'name city');
  return res.status(200).json({ success: true, data: parcel });
}
