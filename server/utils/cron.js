const cron = require('node-cron');
const User = require('../models/User');
const Team = require('../models/Team');
const Standup = require('../models/Standup');
const { sendReminderEmail, sendWeeklyDigest } = require('./email');

const getTodayDate = () => new Date().toISOString().split('T')[0];

const initCronJobs = () => {
  // Daily reminder at 9:00 AM IST (3:30 UTC)
  cron.schedule('30 3 * * 1-5', async () => {
    console.log('⏰ Running daily standup reminder...');
    try {
      const teams = await Team.find().populate('members.user');
      const today = getTodayDate();

      for (const team of teams) {
        const submitted = await Standup.find({
          team: team._id,
          date: today,
        }).select('user');
        const submittedIds = submitted.map((s) => s.user.toString());

        for (const member of team.members) {
          const user = member.user;
          if (!user || !user.notifyEmail) continue;
          if (submittedIds.includes(user._id.toString())) continue;

          await sendReminderEmail(user.email, user.name, team.name);
        }
      }
    } catch (err) {
      console.error('Reminder cron error:', err);
    }
  });

  // Weekly digest every Friday at 5:00 PM IST (11:30 UTC)
  cron.schedule('30 11 * * 5', async () => {
    console.log('📊 Sending weekly digest...');
    try {
      const teams = await Team.find().populate('members.user', 'name email notifyEmail');

      for (const team of teams) {
        const endDate = getTodayDate();
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - 7);
        const startDateStr = startDate.toISOString().split('T')[0];

        const standups = await Standup.find({
          team: team._id,
          date: { $gte: startDateStr, $lte: endDate },
        }).populate('user', 'name');

        const totalExpected = team.members.length * 5; // 5 working days
        const submitRate = Math.round((standups.length / totalExpected) * 100);
        const blockersCount = standups.reduce(
          (acc, s) => acc + s.blockers.length,
          0
        );

        for (const member of team.members) {
          const user = member.user;
          if (!user || !user.notifyEmail) continue;
          await sendWeeklyDigest(user.email, user.name, team.name, {
            submitRate,
            blockersCount,
            totalStandups: standups.length,
          });
        }
      }
    } catch (err) {
      console.error('Weekly digest cron error:', err);
    }
  });

  console.log('✅ Cron jobs initialized');
};

module.exports = { initCronJobs };
