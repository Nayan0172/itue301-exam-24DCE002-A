export default function validateParcel(req, res, next) {
  const { destinationCity, weightKg, serviceType = 'standard' } = req.body || {};

  if (typeof destinationCity !== 'string' || !destinationCity.trim()) {
    return res.status(400).json({ success: false, message: 'Destination city must not be empty.' });
  }
  if (typeof weightKg !== 'number' || !Number.isFinite(weightKg)) {
    return res.status(400).json({ success: false, message: 'Weight must be a number.' });
  }
  if (weightKg < 0.1 || weightKg > 30) {
    return res.status(400).json({ success: false, message: 'Weight must be between 0.1 and 30 kg.' });
  }
  if (!['standard', 'express'].includes(serviceType)) {
    return res.status(400).json({ success: false, message: 'Service type must be standard or express.' });
  }

  req.parcelInput = { ...req.body, destinationCity: destinationCity.trim(), serviceType };
  return next();
}
