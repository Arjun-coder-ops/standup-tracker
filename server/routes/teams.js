const express = require('express');
const Team = require('../models/Team');
const User = require('../models/User');
const { protect } = require('../middleware/auth');

const router = express.Router();

// POST /api/teams — Create a team
router.post('/', protect, async (req, res) => {
  try {
    const { name, description, timezone } = req.body;
    if (!name) return res.status(400).json({ error: 'Team name is required' });

    const team = await Team.create({
      name,
      description,
      timezone,
      admin: req.user._id,
      members: [{ user: req.user._id, role: 'admin' }],
    });

    // Add team to user's teams list
    await User.findByIdAndUpdate(req.user._id, {
      $addToSet: { teams: team._id },
    });

    await team.populate('members.user', 'name email avatar');
    res.status(201).json({ team });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/teams/join — Join via invite code
router.post('/join', protect, async (req, res) => {
  try {
    const { inviteCode } = req.body;
    if (!inviteCode)
      return res.status(400).json({ error: 'Invite code is required' });

    const team = await Team.findOne({
      inviteCode: inviteCode.toUpperCase().trim(),
    });
    if (!team) return res.status(404).json({ error: 'Invalid invite code' });

    const alreadyMember = team.members.some(
      (m) => m.user.toString() === req.user._id.toString()
    );
    if (alreadyMember)
      return res.status(409).json({ error: 'You are already a member' });

    team.members.push({ user: req.user._id, role: 'member' });
    await team.save();

    await User.findByIdAndUpdate(req.user._id, {
      $addToSet: { teams: team._id },
    });

    await team.populate('members.user', 'name email avatar');
    res.json({ team });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/teams — Get my teams
router.get('/', protect, async (req, res) => {
  try {
    const teams = await Team.find({ 'members.user': req.user._id }).populate(
      'members.user',
      'name email avatar'
    );
    res.json({ teams });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/teams/:id — Get team details
router.get('/:id', protect, async (req, res) => {
  try {
    const team = await Team.findById(req.params.id).populate(
      'members.user',
      'name email avatar'
    );
    if (!team) return res.status(404).json({ error: 'Team not found' });

    const isMember = team.members.some(
      (m) => m.user._id.toString() === req.user._id.toString()
    );
    if (!isMember) return res.status(403).json({ error: 'Access denied' });

    res.json({ team });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/teams/:id — Update team (admin only)
router.put('/:id', protect, async (req, res) => {
  try {
    const team = await Team.findById(req.params.id);
    if (!team) return res.status(404).json({ error: 'Team not found' });
    if (team.admin.toString() !== req.user._id.toString())
      return res.status(403).json({ error: 'Only admin can update team' });

    const { name, description, slackWebhook, timezone } = req.body;
    if (name) team.name = name;
    if (description !== undefined) team.description = description;
    if (slackWebhook !== undefined) team.slackWebhook = slackWebhook;
    if (timezone) team.timezone = timezone;
    await team.save();

    await team.populate('members.user', 'name email avatar');
    res.json({ team });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/teams/:id/members/:uid — Remove a member (admin only)
router.delete('/:id/members/:uid', protect, async (req, res) => {
  try {
    const team = await Team.findById(req.params.id);
    if (!team) return res.status(404).json({ error: 'Team not found' });
    if (team.admin.toString() !== req.user._id.toString())
      return res.status(403).json({ error: 'Only admin can remove members' });

    team.members = team.members.filter(
      (m) => m.user.toString() !== req.params.uid
    );
    await team.save();

    await User.findByIdAndUpdate(req.params.uid, {
      $pull: { teams: team._id },
    });

    res.json({ message: 'Member removed' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/teams/:id/invite — Regenerate invite code
router.post('/:id/invite', protect, async (req, res) => {
  try {
    const team = await Team.findById(req.params.id);
    if (!team) return res.status(404).json({ error: 'Team not found' });
    if (team.admin.toString() !== req.user._id.toString())
      return res.status(403).json({ error: 'Only admin can regenerate code' });

    await team.regenerateInviteCode();
    res.json({ inviteCode: team.inviteCode });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
