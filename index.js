require('dotenv').config();
const axios = require('axios');
const nodemailer = require('nodemailer');
const cron = require('node-cron');

const API_URL = 'https://cineplex-web-api.cineplexbd.com/api/v1/movie/spider-man-brand-new-day/detail';

// Email configuration
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

let isTicketFound = false;

async function checkTickets() {
    if (isTicketFound) return;
    
    console.log(`[${new Date().toLocaleString()}] Checking for tickets...`);
    
    try {
        const rawToken = process.env.BEARER_TOKEN || '';
        const cleanToken = rawToken.replace(/^Bearer\s+/i, '');
        
        const response = await axios.post(API_URL, {}, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                'Accept': 'application/json',
                'Authorization': `Bearer ${cleanToken}`
            }
        });

        // The Cineplex API returns a 200 OK HTTP status even when the token expires!
        // Instead of triggering the 'catch' block, it returns a JSON payload with code 401.
        if (response.data?.code === 401 || response.data?.status === 'error') {
            console.log('⚠️ ALERT: Bearer token has expired!');
            await sendNotification(
                '⚠️ Action Required: Cineplex Token Expired',
                'The API token for your ticket checker has expired. Please open the website, get a new Bearer token from the Network tab, and update your Environment Variables on Render.'
            );
            return;
        }

        const status = response.data?.data?.status;

        if (status === 1) {
            console.log('🎉 TICKETS ARE AVAILABLE!');
            isTicketFound = true;
            await sendNotification(
                'Spider-Man Tickets Available! 🕷️',
                'Tickets for Spider-Man: Brand New Day are now available!\nGo to: https://www.cineplexbd.com/detail/spider-man-brand-new-day'
            );
        } else {
            console.log(`Still coming soon. Current status: ${status}`);
        }
    } catch (error) {
        if (error.response?.status === 401 || error.response?.status === 403) {
            console.log('⚠️ ALERT: Bearer token has expired!');
            await sendNotification(
                '⚠️ Action Required: Cineplex Token Expired',
                'The API token for your ticket checker has expired. Please open the website, get a new Bearer token from the Network tab, and update your .env file.'
            );
        } else {
            console.error('Error checking API:', error.message);
        }
    }
}

async function sendNotification(subject, text) {
    try {
        await transporter.sendMail({
            from: process.env.EMAIL_USER,
            to: process.env.EMAIL_USER, // Sending to yourself
            subject: subject,
            text: text
        });
        console.log(`Email notification sent: "${subject}"`);
    } catch (error) {
        console.error('Failed to send email:', error.message);
    }
}

console.log('🕷️ Spider-Man Ticket Checker Started!');
console.log('Will check every 10 minutes.');

// Run immediately on start
checkTickets();

// Schedule to run every 10 minutes
cron.schedule('*/10 * * * *', () => {
    checkTickets();
});

// --- DUMMY WEB SERVER FOR RENDER ---
// Render Web Services require an open port to stay alive.
const express = require('express');
const app = express();
const port = process.env.PORT || 3000;

app.get('/', (req, res) => {
    res.send('Spider-Man Ticket Checker is alive and running! 🕷️');
});

app.listen(port, () => {
    console.log(`Dummy web server listening on port ${port}`);
});
