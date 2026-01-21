import nodemailer from 'nodemailer';

// Gmail configuration
const GMAIL_USER = 'akilanramesh@gmail.com';
const GMAIL_APP_PASSWORD = process.env.GMAIL_APP_PASSWORD || '';

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;

  if (!GMAIL_APP_PASSWORD) {
    console.warn('WARNING: GMAIL_APP_PASSWORD not set. Emails will not be sent.');
    console.warn('To enable email sending:');
    console.warn('1. Go to https://myaccount.google.com/apppasswords');
    console.warn('2. Generate an App Password for "Mail"');
    console.warn('3. Set GMAIL_APP_PASSWORD environment variable');
    return null;
  }

  transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: GMAIL_USER,
      pass: GMAIL_APP_PASSWORD,
    },
  });

  console.log('Gmail transporter configured for:', GMAIL_USER);
  return transporter;
}

export async function sendVerificationEmail(email, code) {
  const transport = getTransporter();

  if (!transport) {
    console.log('Email not configured. Verification code for', email, ':', code);
    return { messageId: null, previewUrl: null, code };
  }

  const mailOptions = {
    from: `"Snowflake Q&A" <${GMAIL_USER}>`,
    to: email,
    subject: 'Verify your email - Snowflake Q&A',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #29B5E8, #1D3557); padding: 30px; text-align: center;">
          <h1 style="color: white; margin: 0;">Snowflake Q&A</h1>
        </div>
        <div style="padding: 30px; background: #f9f9f9;">
          <h2 style="color: #1D3557;">Verify Your Email</h2>
          <p style="color: #666;">Thank you for registering! Please use the verification code below to complete your registration:</p>
          <div style="background: white; border: 2px solid #29B5E8; border-radius: 10px; padding: 20px; text-align: center; margin: 20px 0;">
            <span style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #1D3557;">${code}</span>
          </div>
          <p style="color: #666;">This code will expire in 10 minutes.</p>
          <p style="color: #999; font-size: 12px;">If you didn't create an account, you can safely ignore this email.</p>
        </div>
      </div>
    `,
    text: `Your Snowflake Q&A verification code is: ${code}. This code expires in 10 minutes.`
  };

  const info = await transport.sendMail(mailOptions);
  console.log('Verification email sent to:', email);

  return { messageId: info.messageId };
}

export function generateVerificationCode() {
  // Generate a 6-digit code
  return Math.floor(100000 + Math.random() * 900000).toString();
}
