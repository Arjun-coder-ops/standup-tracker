const nodemailer = require('nodemailer');

const createTransporter = () =>
  nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

const sendReminderEmail = async (to, name, teamName) => {
  if (!process.env.EMAIL_USER) return;
  try {
    const transporter = createTransporter();
    await transporter.sendMail({
      from: `"Standup Tracker" <${process.env.EMAIL_USER}>`,
      to,
      subject: `⏰ Don't forget your standup for ${teamName}!`,
      html: `
        <div style="font-family: sans-serif; max-width: 500px; margin: 0 auto;">
          <h2 style="color: #1a1a2e;">Hey ${name}! 👋</h2>
          <p>You haven't submitted your standup for <strong>${teamName}</strong> today.</p>
          <p>It only takes 2 minutes — let your team know what you're up to!</p>
          <a href="${process.env.CLIENT_URL}/dashboard"
             style="display:inline-block;background:#6c63ff;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;margin-top:12px;">
            Submit Standup
          </a>
          <p style="color:#888;font-size:12px;margin-top:24px;">
            You're receiving this because you're a member of ${teamName}.
          </p>
        </div>
      `,
    });
  } catch (err) {
    console.error('Email send error:', err.message);
  }
};

const sendWeeklyDigest = async (to, name, teamName, stats) => {
  if (!process.env.EMAIL_USER) return;
  try {
    const transporter = createTransporter();
    await transporter.sendMail({
      from: `"Standup Tracker" <${process.env.EMAIL_USER}>`,
      to,
      subject: `📊 Weekly digest for ${teamName}`,
      html: `
        <div style="font-family: sans-serif; max-width: 500px; margin: 0 auto;">
          <h2 style="color: #1a1a2e;">Weekly Digest — ${teamName}</h2>
          <p>Hi ${name}, here's how your team did this week:</p>
          <table style="width:100%;border-collapse:collapse;margin-top:16px;">
            <tr style="background:#f5f5f5;">
              <td style="padding:10px 12px;">Submission rate</td>
              <td style="padding:10px 12px;font-weight:bold;">${stats.submitRate}%</td>
            </tr>
            <tr>
              <td style="padding:10px 12px;">Total standups</td>
              <td style="padding:10px 12px;font-weight:bold;">${stats.totalStandups}</td>
            </tr>
            <tr style="background:#f5f5f5;">
              <td style="padding:10px 12px;">Blockers reported</td>
              <td style="padding:10px 12px;font-weight:bold;color:#e74c3c;">${stats.blockersCount}</td>
            </tr>
          </table>
          <a href="${process.env.CLIENT_URL}/dashboard"
             style="display:inline-block;background:#6c63ff;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;margin-top:20px;">
            View Dashboard
          </a>
        </div>
      `,
    });
  } catch (err) {
    console.error('Weekly digest error:', err.message);
  }
};

module.exports = { sendReminderEmail, sendWeeklyDigest };
