require('dotenv').config();
const emailChannel = require('../channels/email');
const { dispatchNotification } = require('./notificationDispatcher');

async function sendTestEmail() {
  return emailChannel.send({
    destination: process.env.EMAIL_USER,
    title: 'Price Tracker Test Email',
    message: 'Your Nodemailer configuration is working properly.',
    currentPrice: 'n/a',
    url: '',
  });
}

module.exports = { dispatchNotification, sendTestEmail };