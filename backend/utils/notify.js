// utils/notify.js
import nodemailer from "nodemailer";
// import twilio from "twilio";  // Uncomment if you add SMS later

// ================== EMAIL TRANSPORTER (Reusable) ==================
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER, // Gmail from .env
    pass: process.env.EMAIL_PASS, // Gmail App Password
  },
});

// Test the email configuration on startup
const testEmailConfig = async () => {
  try {
    console.log("📧 Testing email configuration...");
    console.log(`📧 Email User: ${process.env.EMAIL_USER ? '✓ Set' : '❌ Missing'}`);
    console.log(`📧 Email Pass: ${process.env.EMAIL_PASS ? '✓ Set' : '❌ Missing'}`);

    await transporter.verify();
    console.log("✅ Email configuration verified successfully");
  } catch (error) {
    console.error("❌ Email configuration failed:", error.message);
    console.error("📧 Check EMAIL_USER and EMAIL_PASS in .env file");
  }
};

// Call test on module load
testEmailConfig();

// ================== EMAIL NOTIFICATIONS ==================
export const sendEmail = async (to, subject, message) => {
  try {
    console.log(`📧 Attempting to send email to: ${to}`);
    console.log(`📧 Subject: ${subject}`);

    const mailOptions = {
      from: `"Rice Mill Notifications" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      text: message,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background-color: #059669; color: white; padding: 20px; text-align: center;">
            <h1>🌾 Rice Mill Notification</h1>
          </div>
          <div style="padding: 20px; background-color: #f9fafb;">
            <p style="font-size: 16px; line-height: 1.6; color: #374151;">
              ${message.replace(/\n/g, '<br>')}
            </p>
          </div>
          <div style="background-color: #e5e7eb; padding: 10px; text-align: center; font-size: 12px; color: #6b7280;">
            <p>This is an automated notification from Rice Mill Management System</p>
          </div>
        </div>
      `
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`✅ Email successfully sent to ${to}`);
    console.log(`📧 Message ID: ${info.messageId}`);
    console.log(`📧 Response: ${info.response}`);
    return info;
  } catch (error) {
    console.error(`❌ Email failed to ${to}:`, error.message);
    console.error(`❌ Error code: ${error.code}`);
    console.error(`❌ Error command: ${error.command}`);

    // More specific error messages
    if (error.code === 'EAUTH') {
      console.error("📧 Authentication failed - check EMAIL_USER and EMAIL_PASS");
    } else if (error.code === 'ENOTFOUND') {
      console.error("📧 Network error - check internet connection");
    } else if (error.code === 'ETIMEDOUT') {
      console.error("📧 Timeout error - email server not responding");
    }

    throw error;
  }
};

// ================== UNIVERSAL NOTIFY ==================
export const sendNotification = async (user, message, subject = "⚡ Rice Mill Notification") => {
  try {
    console.log(`📢 Sending notification to user: ${user.name || user._id}`);
    console.log(`📧 User email: ${user.email || 'No email'}`);
    console.log(`📱 User phone: ${user.phone || 'No phone'}`);

    // Prefer email first
    if (user.email) {
      await sendEmail(user.email, subject, message);
      console.log(`✅ Notification sent successfully to ${user.email}`);
    } else {
      console.warn(`⚠️ No email address for user ${user.name || user._id}`);
    }

    // Later, enable SMS
    /*
    if (user.phone) {
      const client = twilio(process.env.TWILIO_SID, process.env.TWILIO_AUTH_TOKEN);
      await client.messages.create({
        body: message,
        from: process.env.TWILIO_PHONE,
        to: user.phone,
      });
      console.log(`📱 SMS sent to ${user.phone}`);
    }
    */
  } catch (err) {
    console.error(`❌ Failed to notify ${user.name || user._id}:`, err.message);
    console.error(`❌ User details:`, {
      id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone
    });
  }
};

// ================== POWER CUT SPECIFIC NOTIFICATIONS ==================
export const sendPowerCutNotification = async (user, message) => {
  return sendNotification(user, message, "⚡ Power Cut Alert - Rice Mill");
};

export const sendPowerRestoredNotification = async (user, message) => {
  return sendNotification(user, message, "✅ Power Restored - Rice Mill");
};
