const nodemailer = require('nodemailer');
require('dotenv').config();

// Standard Gmail configuration using your existing variables
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: { 
    user: process.env.EMAIL_USER, 
    pass: process.env.EMAIL_PASS 
  },
});

// The dispatcher expects exactly this 'send' function signature
async function send({ destination, title, message, url, currentPrice }) {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    throw new Error('EMAIL_USER and EMAIL_PASS are missing in .env');
  }

  return transporter.sendMail({
    from: process.env.EMAIL_USER,
    to: destination, // The dispatcher passes the user's email address here
    subject: title,
    text: `${message}\n\nCurrent Price: ₹${currentPrice}\nLink: ${url}`,
  });
}

module.exports = { send };