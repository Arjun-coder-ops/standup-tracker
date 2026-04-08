const https = require('https');
const url = require('url');

const sendSlackNotification = async (webhookUrl, userName, standup) => {
  try {
    const moodEmoji = {
      great: '🚀',
      good: '😊',
      okay: '😐',
      blocked: '🚧',
      stressed: '😓',
    };

    const blockerText =
      standup.blockers && standup.blockers.length > 0
        ? `\n*🚧 Blockers:* ${standup.blockers.join(', ')}`
        : '';

    const payload = JSON.stringify({
      text: `${moodEmoji[standup.mood] || '📋'} *${userName}* submitted their standup`,
      blocks: [
        {
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: `${moodEmoji[standup.mood] || '📋'} *${userName}* just submitted their standup`,
          },
        },
        {
          type: 'section',
          fields: [
            { type: 'mrkdwn', text: `*✅ Yesterday:*\n${standup.did}` },
            { type: 'mrkdwn', text: `*🎯 Today:*\n${standup.doing}` },
          ],
        },
        ...(blockerText
          ? [{ type: 'section', text: { type: 'mrkdwn', text: blockerText } }]
          : []),
      ],
    });

    const parsed = url.parse(webhookUrl);
    const options = {
      hostname: parsed.hostname,
      path: parsed.path,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload),
      },
    };

    await new Promise((resolve, reject) => {
      const req = https.request(options, resolve);
      req.on('error', reject);
      req.write(payload);
      req.end();
    });
  } catch (err) {
    console.error('Slack notification error:', err.message);
  }
};

module.exports = { sendSlackNotification };
