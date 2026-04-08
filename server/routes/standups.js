const express = require('express');
const Standup = require('../models/Standup');
const Team = require('../models/Team');
const { protect } = require('../middleware/auth');
const { sendSlackNotification } = require('../utils/slack');

const router = express.Router();

const getTodayDate = () => new Date().toISOString().split('T')[0];

// Verify user is a team member
const verifyMembership = async (teamId, userId) => {
  const team = await Team.findById(teamId);
  if (!team) return null;
  const isMember = team.members.some(
    (m) => m.user.toString() === userId.toString()
  );
  return isMember ? team : null;
};

// POST /api/standups — Submit today's standup
router.post('/', protect, async (req, res) => {
  try {
    const { teamId, did, doing, blockers, mood, tasks } = req.body;
    if (!teamId || !did || !doing)
      return res.status(400).json({ error: 'teamId, did, and doing are required' });

    const team = await verifyMembership(teamId, req.user._id);
    if (!team) return res.status(403).json({ error: 'Not a team member' });

    const date = getTodayDate();
    const standup = await Standup.create({
      user: req.user._id,
      team: teamId,
      date,
      did,
      doing,
      blockers: blockers || [],
      mood: mood || 'good',
      tasks: tasks || [],
    });

    await standup.populate('user', 'name email avatar');
    await standup.populate('tasks', 'title status priority');

    // Emit real-time event to team room
    const io = req.app.get('io');
    io.to(`team-${teamId}`).emit('standup-submitted', {
      standup,
      userName: req.user.name,
    });

    // Send Slack notification if configured
    if (team.slackWebhook) {
      sendSlackNotification(team.slackWebhook, req.user.name, standup);
    }

    res.status(201).json({ standup });
  } catch (err) {
    if (err.code === 11000)
      return res.status(409).json({ error: 'You already submitted a standup today' });
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/standups/:id — Edit standup (same day only)
router.put('/:id', protect, async (req, res) => {
  try {
    const standup = await Standup.findById(req.params.id);
    if (!standup) return res.status(404).json({ error: 'Standup not found' });
    if (standup.user.toString() !== req.user._id.toString())
      return res.status(403).json({ error: 'Not your standup' });
    if (standup.date !== getTodayDate())
      return res.status(400).json({ error: 'Can only edit today\'s standup' });

    const { did, doing, blockers, mood, tasks } = req.body;
    if (did) standup.did = did;
    if (doing) standup.doing = doing;
    if (blockers !== undefined) standup.blockers = blockers;
    if (mood) standup.mood = mood;
    if (tasks !== undefined) standup.tasks = tasks;
    await standup.save();

    await standup.populate('user', 'name email avatar');
    res.json({ standup });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/standups/today/:teamId — Team standups for today
router.get('/today/:teamId', protect, async (req, res) => {
  try {
    const team = await verifyMembership(req.params.teamId, req.user._id);
    if (!team) return res.status(403).json({ error: 'Not a team member' });

    const standups = await Standup.find({
      team: req.params.teamId,
      date: getTodayDate(),
    })
      .populate('user', 'name email avatar')
      .populate('tasks', 'title status priority')
      .sort({ createdAt: -1 });

    // Members who haven't submitted
    const submittedIds = standups.map((s) => s.user._id.toString());
    const missing = team.members
      .filter((m) => !submittedIds.includes(m.user.toString()))
      .map((m) => m.user);

    res.json({ standups, missing });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/standups/team/:teamId?startDate=&endDate= — Standups by date range
router.get('/team/:teamId', protect, async (req, res) => {
  try {
    const team = await verifyMembership(req.params.teamId, req.user._id);
    if (!team) return res.status(403).json({ error: 'Not a team member' });

    const { startDate, endDate } = req.query;
    const query = { team: req.params.teamId };
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = startDate;
      if (endDate) query.date.$lte = endDate;
    }

    const standups = await Standup.find(query)
      .populate('user', 'name email avatar')
      .sort({ date: -1, createdAt: -1 });

    res.json({ standups });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/standups/me/:teamId — My standup history
router.get('/me/:teamId', protect, async (req, res) => {
  try {
    const standups = await Standup.find({
      user: req.user._id,
      team: req.params.teamId,
    })
      .populate('tasks', 'title status')
      .sort({ date: -1 })
      .limit(30);

    res.json({ standups });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/standups/missing/:teamId — Who hasn't submitted today
router.get('/missing/:teamId', protect, async (req, res) => {
  try {
    const team = await Team.findById(req.params.teamId).populate(
      'members.user',
      'name email avatar'
    );
    if (!team) return res.status(404).json({ error: 'Team not found' });

    const submitted = await Standup.find({
      team: req.params.teamId,
      date: getTodayDate(),
    }).select('user');

    const submittedIds = submitted.map((s) => s.user.toString());
    const missing = team.members.filter(
      (m) => !submittedIds.includes(m.user._id.toString())
    );

    res.json({ missing });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
