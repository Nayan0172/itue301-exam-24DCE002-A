export function notFoundHandler(req, res) {
  res.status(404).json({ success: false, message: 'Route not found.' });
}

export default function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  if (error?.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, message: 'Request body contains invalid JSON.' });
  }
  if (error?.name === 'ValidationError') {
    const messages = Object.values(error.errors || {}).map((item) => item.message);
    return res.status(400).json({
      success: false,
      message: messages.length ? messages.join(' ') : 'Request validation failed.',
    });
  }
  if (error?.code === 11000) {
    return res.status(409).json({ success: false, message: 'A record with that value already exists.' });
  }
  if (error?.name === 'CastError') {
    return res.status(400).json({ success: false, message: 'A supplied identifier or value is invalid.' });
  }

  console.error('[ERROR]', error?.message || 'Unexpected server error.');
  return res.status(500).json({ success: false, message: 'An unexpected server error occurred.' });
}
