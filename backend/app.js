const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

const authRoutes = require('./routes/auth');
const projectRoutes = require('./routes/projects');
const enquiryRoutes = require('./routes/enquiries');
const blogRoutes = require('./routes/blogs');
const contactRoutes = require('./routes/contactRoutes');
const floorRoutes = require('./routes/floors');

const limit = (max, message, options = {}) => rateLimit({
  windowMs: 15 * 60 * 1000,
  max,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message },
  ...options
});

const createApp = () => {
  const app = express();

  // Render puts one proxy in front of the app. Without this, all visitors share one rate limit.
  app.set('trust proxy', 1);

  app.use(helmet({
    crossOriginEmbedderPolicy: false,
    contentSecurityPolicy: false // JSON API only, the site is served by Vercel
  }));
  if (process.env.NODE_ENV !== 'test') app.use(morgan('dev'));
  // CORS comes before the limiters so the browser can read a 429 message.
  app.use(cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
  }));
  app.use('/api/', limit(200, 'Too many requests from this IP, please try again after 15 minutes'));
  app.use('/api/auth/login', limit(10, 'Too many login attempts, please try again after 15 minutes', { skipSuccessfulRequests: true }));

  // Only form posts are limited here, the admin reads and updates enquiries on the same path.
  const formLimiter = limit(20, 'Too many enquiries sent, please try again after 15 minutes', { skip: (req) => req.method !== 'POST' });
  app.use(['/api/enquiries', '/api/contact'], formLimiter);

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: false, limit: '1mb' }));

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', time: new Date() });
  });

  // Render pings the root path
  app.get('/', (req, res) => {
    res.json({ message: 'Nilaveen Estates API is active', status: 'ok' });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/projects', projectRoutes);
  app.use('/api/enquiries', enquiryRoutes);
  app.use('/api/blogs', blogRoutes);
  app.use('/api/contact', contactRoutes);
  app.use('/api/floors', floorRoutes);

  // Express needs all four arguments to treat this as the error handler.
  app.use((err, req, res, _next) => {
    const status = err.status || 500;
    if (status >= 500) console.error(err);
    res.status(status).json({ message: status >= 500 ? 'Server error' : err.message });
  });

  return app;
};

module.exports = createApp;
