export default function requestLogger(req, res, next) {
  const startedAt = Date.now();
  const requestPath = req.originalUrl.split('?')[0];
  res.on('finish', () => {
    const responseTime = Date.now() - startedAt;
    console.log(`[${req.method}] [${requestPath}] [${res.statusCode}] [${responseTime} ms]`);
  });
  next();
}
