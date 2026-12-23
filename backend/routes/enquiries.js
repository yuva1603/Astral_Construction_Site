const express = require('express');
const router = express.Router();
const Enquiry = require('../models/Enquiry');
const { protect } = require('../middleware/authMiddleware');
const { publish } = require('../live/bus');
const nodemailer = require('nodemailer');

const TYPES = ['brochure', 'general', 'nri', 'career'];
const LIMITS = { name: 100, phone: 30, email: 200, city: 100, projectInterested: 150, message: 2000 };

const readText = (value) => (typeof value === 'string' ? value.trim() : '');

// Form text goes into an HTML email, so it must not be able to add its own HTML.
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// @desc    Submit new enquiry
// @route   POST /api/enquiries
// @access  Public
router.post('/', async (req, res) => {
  try {
    const body = req.body || {};
    const { name, phone, email, city, projectInterested, message } = Object.fromEntries(
      Object.keys(LIMITS).map((field) => [field, readText(body[field])])
    );
    const type = TYPES.includes(body.type) ? body.type : 'general';

    if (!name || !phone || !email || !projectInterested) {
      return res.status(400).json({ message: 'Please provide all required fields' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ message: 'Please enter a valid email address' });
    }
    const tooLong = Object.keys(LIMITS).find((field) => readText(body[field]).length > LIMITS[field]);
    if (tooLong) {
      return res.status(400).json({ message: `${tooLong} is too long` });
    }

    const enquiry = new Enquiry({
      name,
      phone,
      email,
      city,
      projectInterested,
      message,
      type
    });

    const savedEnquiry = await enquiry.save();
    publish('/topic/leads', savedEnquiry);

    // Nodemailer flow
    try {
      if (process.env.SMTP_HOST && process.env.SMTP_USER) {
        const transporter = nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port: process.env.SMTP_PORT || 587,
          secure: process.env.SMTP_SECURE === 'true',
          auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS
          }
        });

        const mailOptions = {
          from: `"Nilaveen Estates" <${process.env.SMTP_USER}>`,
          to: process.env.NOTIFICATION_EMAIL || process.env.SMTP_USER,
          subject: `New Lead - ${projectInterested} (${type})`.replace(/[\r\n]+/g, ' '),
          html: `
            <h3>New Customer Enquiry Details</h3>
            <p><strong>Name:</strong> ${escapeHtml(name)}</p>
            <p><strong>Phone:</strong> ${escapeHtml(phone)}</p>
            <p><strong>Email:</strong> ${escapeHtml(email)}</p>
            <p><strong>City:</strong> ${escapeHtml(city || 'Not provided')}</p>
            <p><strong>Project of Interest:</strong> ${escapeHtml(projectInterested)}</p>
            <p><strong>Enquiry Type:</strong> ${type}</p>
            <p><strong>Message:</strong> ${escapeHtml(message || 'No message')}</p>
            <hr />
            <p>This is an automated notification from Nilaveen Estates Server.</p>
          `
        };

        await transporter.sendMail(mailOptions);
        console.log(`Notification email sent successfully for ${email}`);
      } else {
        console.log('Skipping Nodemailer email: SMTP settings not configured in .env');
      }
    } catch (emailError) {
      // Log email error but do NOT crash the API request, so that user gets a 201 response since enquiry was saved!
      console.error(`Nodemailer error: ${emailError.message}`);
    }

    res.status(201).json({
      success: true,
      message: 'Enquiry submitted successfully'
    });
  } catch (error) {
    console.error(`Enquiry submission error: ${error.message}`);
    res.status(500).json({ message: 'Server error during enquiry submission' });
  }
});

// @desc    Get all enquiries
// @route   GET /api/enquiries
// @access  Private/Admin
router.get('/', protect, async (req, res) => {
  try {
    const enquiries = await Enquiry.find().sort({ createdAt: -1 });
    res.json(enquiries);
  } catch (error) {
    console.error(`Get enquiries error: ${error.message}`);
    res.status(500).json({ message: 'Server error fetching enquiries' });
  }
});

// @desc    Update enquiry status
// @route   PUT /api/enquiries/:id/status
// @access  Private/Admin
router.put('/:id/status', protect, async (req, res) => {
  try {
    const { status } = req.body;
    if (!status || !['new', 'contacted', 'converted'].includes(status)) {
      return res.status(400).json({ message: 'Please provide a valid status' });
    }

    const enquiry = await Enquiry.findById(req.params.id);
    if (!enquiry) {
      return res.status(404).json({ message: 'Enquiry not found' });
    }

    enquiry.status = status;
    const updatedEnquiry = await enquiry.save();
    publish('/topic/leads', updatedEnquiry);
    res.json(updatedEnquiry);
  } catch (error) {
    console.error(`Update enquiry status error: ${error.message}`);
    res.status(500).json({ message: 'Server error updating enquiry status' });
  }
});

module.exports = router;
