const express = require('express');
const Task = require('../models/Task');
const Team = require('../models/Team');
const { protect } = require('../middleware/auth');

const router = express.Router();

const verifyMembership = async (teamId, userId) => {
  const team = await Team.findById(teamId);
  if (!team) return false;
  return team.members.some((m) => m.user.toString() === userId.toString());
};

// POST /api/tasks — Create a task
router.post('/', protect, async (req, res) => {
  try {
    const { title, description, teamId, assignee, priority, sprint, dueDate, tags } = req.body;
    if (!title || !teamId)
      return res.status(400).json({ error: 'Title and teamId are required' });

    const isMember = await verifyMembership(teamId, req.user._id);
    if (!isMember) return res.status(403).json({ error: 'Not a team member' });

    const task = await Task.create({
      title,
      description,
      team: teamId,
      assignee: assignee || null,
      createdBy: req.user._id,
      priority,
      sprint,
      dueDate,
      tags,
    });

    await task.populate('assignee', 'name avatar');
    await task.populate('createdBy', 'name avatar');

    const io = req.app.get('io');
    io.to(`team-${teamId}`).emit('task-created', { task });

    res.status(201).json({ task });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/tasks/team/:teamId — All tasks for a team
router.get('/team/:teamId', protect, async (req, res) => {
  try {
    const isMember = await verifyMembership(req.params.teamId, req.user._id);
    if (!isMember) return res.status(403).json({ error: 'Not a team member' });

    const { status, sprint, assignee } = req.query;
    const query = { team: req.params.teamId };
    if (status) query.status = status;
    if (sprint) query.sprint = sprint;
    if (assignee) query.assignee = assignee;

    const tasks = await Task.find(query)
      .populate('assignee', 'name avatar')
      .populate('createdBy', 'name avatar')
      .sort({ createdAt: -1 });

    res.json({ tasks });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/tasks/my/:teamId — My assigned tasks
router.get('/my/:teamId', protect, async (req, res) => {
  try {
    const tasks = await Task.find({
      team: req.params.teamId,
      assignee: req.user._id,
    })
      .populate('createdBy', 'name avatar')
      .sort({ priority: -1, createdAt: -1 });

    res.json({ tasks });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/tasks/:id/status — Update status only (partial update)
router.patch('/:id/status', protect, async (req, res) => {
  try {
    const { status } = req.body;
    if (!['todo', 'inprogress', 'done'].includes(status))
      return res.status(400).json({ error: 'Invalid status' });

    const task = await Task.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    )
      .populate('assignee', 'name avatar')
      .populate('createdBy', 'name avatar');

    if (!task) return res.status(404).json({ error: 'Task not found' });

    const io = req.app.get('io');
    io.to(`team-${task.team}`).emit('task-updated', { task });

    res.json({ task });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/tasks/:id — Full task update
router.put('/:id', protect, async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ error: 'Task not found' });

    const isMember = await verifyMembership(task.team, req.user._id);
    if (!isMember) return res.status(403).json({ error: 'Not a team member' });

    const { title, description, assignee, priority, sprint, dueDate, tags, status } = req.body;
    if (title) task.title = title;
    if (description !== undefined) task.description = description;
    if (assignee !== undefined) task.assignee = assignee;
    if (priority) task.priority = priority;
    if (sprint) task.sprint = sprint;
    if (dueDate !== undefined) task.dueDate = dueDate;
    if (tags !== undefined) task.tags = tags;
    if (status) task.status = status;
    await task.save();

    await task.populate('assignee', 'name avatar');
    await task.populate('createdBy', 'name avatar');

    const io = req.app.get('io');
    io.to(`team-${task.team}`).emit('task-updated', { task });

    res.json({ task });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/tasks/:id
router.delete('/:id', protect, async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ error: 'Task not found' });
    if (task.createdBy.toString() !== req.user._id.toString())
      return res.status(403).json({ error: 'Only task creator can delete' });

    await task.deleteOne();

    const io = req.app.get('io');
    io.to(`team-${task.team}`).emit('task-deleted', { taskId: task._id });

    res.json({ message: 'Task deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
