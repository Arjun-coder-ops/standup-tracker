const express = require('express');
const mongoose = require('mongoose');
const Standup = require('../models/Standup');
const Task = require('../models/Task');
const { protect } = require('../middleware/auth');

const router = express.Router();

// GET /api/analytics/streaks/:teamId — Submission streaks per member
router.get('/streaks/:teamId', protect, async (req, res) => {
  try {
    const last30Days = [];
    for (let i = 29; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      last30Days.push(d.toISOString().split('T')[0]);
    }

    // Aggregation: count submissions per user per day
    const data = await Standup.aggregate([
      {
        $match: {
          team: new mongoose.Types.ObjectId(req.params.teamId),
          date: { $in: last30Days },
        },
      },
      {
        $group: {
          _id: { user: '$user', date: '$date' },
          count: { $sum: 1 },
        },
      },
      {
        $group: {
          _id: '$_id.user',
          submittedDates: { $push: '$_id.date' },
          totalSubmissions: { $sum: '$count' },
        },
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'user',
        },
      },
      { $unwind: '$user' },
      {
        $project: {
          'user.name': 1,
          'user.avatar': 1,
          submittedDates: 1,
          totalSubmissions: 1,
        },
      },
    ]);

    res.json({ streaks: data, days: last30Days });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/analytics/blockers/:teamId — Blocker frequency over time
router.get('/blockers/:teamId', protect, async (req, res) => {
  try {
    const data = await Standup.aggregate([
      {
        $match: {
          team: new mongoose.Types.ObjectId(req.params.teamId),
          'blockers.0': { $exists: true }, // only standups with blockers
        },
      },
      {
        $group: {
          _id: '$date',
          blockerCount: { $sum: { $size: '$blockers' } },
          affected: { $addToSet: '$user' },
        },
      },
      { $sort: { _id: 1 } },
      {
        $project: {
          date: '$_id',
          blockerCount: 1,
          affectedCount: { $size: '$affected' },
          _id: 0,
        },
      },
    ]);

    res.json({ blockers: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/analytics/velocity/:teamId — Sprint task completion rate
router.get('/velocity/:teamId', protect, async (req, res) => {
  try {
    const data = await Task.aggregate([
      {
        $match: { team: new mongoose.Types.ObjectId(req.params.teamId) },
      },
      {
        $group: {
          _id: '$sprint',
          total: { $sum: 1 },
          done: {
            $sum: { $cond: [{ $eq: ['$status', 'done'] }, 1, 0] },
          },
          inProgress: {
            $sum: { $cond: [{ $eq: ['$status', 'inprogress'] }, 1, 0] },
          },
        },
      },
      {
        $project: {
          sprint: '$_id',
          total: 1,
          done: 1,
          inProgress: 1,
          completionRate: {
            $round: [{ $multiply: [{ $divide: ['$done', '$total'] }, 100] }, 1],
          },
          _id: 0,
        },
      },
      { $sort: { sprint: 1 } },
    ]);

    res.json({ velocity: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
