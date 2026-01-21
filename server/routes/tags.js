import express from 'express';
import db from '../database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// All routes require authentication
router.use(authenticateToken);

// Get all user's tags
router.get('/', (req, res) => {
  try {
    const tags = db.prepare('SELECT * FROM user_tags WHERE user_id = ? ORDER BY name').all(req.user.id);
    res.json({ success: true, data: tags });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Create a new tag
router.post('/', (req, res) => {
  try {
    const { name, color } = req.body;

    if (!name || name.trim().length === 0) {
      return res.status(400).json({ success: false, error: 'Tag name is required' });
    }

    // Check if tag already exists for this user
    const existing = db.prepare('SELECT id FROM user_tags WHERE user_id = ? AND name = ?').get(req.user.id, name.trim());
    if (existing) {
      return res.status(400).json({ success: false, error: 'Tag already exists' });
    }

    const result = db.prepare('INSERT INTO user_tags (user_id, name, color) VALUES (?, ?, ?)').run(
      req.user.id,
      name.trim(),
      color || '#6B7280'
    );

    const tag = db.prepare('SELECT * FROM user_tags WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ success: true, data: tag, message: 'Tag created successfully' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Update a tag
router.put('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { name, color } = req.body;

    const tag = db.prepare('SELECT * FROM user_tags WHERE id = ? AND user_id = ?').get(id, req.user.id);
    if (!tag) {
      return res.status(404).json({ success: false, error: 'Tag not found' });
    }

    // Check for duplicate name
    if (name && name !== tag.name) {
      const existing = db.prepare('SELECT id FROM user_tags WHERE user_id = ? AND name = ? AND id != ?').get(req.user.id, name.trim(), id);
      if (existing) {
        return res.status(400).json({ success: false, error: 'Tag name already exists' });
      }
    }

    db.prepare('UPDATE user_tags SET name = ?, color = ? WHERE id = ?').run(
      name?.trim() || tag.name,
      color || tag.color,
      id
    );

    const updatedTag = db.prepare('SELECT * FROM user_tags WHERE id = ?').get(id);
    res.json({ success: true, data: updatedTag, message: 'Tag updated successfully' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Delete a tag
router.delete('/:id', (req, res) => {
  try {
    const { id } = req.params;

    const tag = db.prepare('SELECT * FROM user_tags WHERE id = ? AND user_id = ?').get(id, req.user.id);
    if (!tag) {
      return res.status(404).json({ success: false, error: 'Tag not found' });
    }

    db.prepare('DELETE FROM user_tags WHERE id = ?').run(id);
    res.json({ success: true, message: 'Tag deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get tags for a specific question
router.get('/question/:questionId', (req, res) => {
  try {
    const { questionId } = req.params;

    const tags = db.prepare(`
      SELECT ut.* FROM user_tags ut
      JOIN question_tags qt ON ut.id = qt.tag_id
      WHERE qt.user_id = ? AND qt.question_id = ?
    `).all(req.user.id, questionId);

    res.json({ success: true, data: tags });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Add tag to a question
router.post('/question/:questionId', (req, res) => {
  try {
    const { questionId } = req.params;
    const { tagId } = req.body;

    if (!tagId) {
      return res.status(400).json({ success: false, error: 'Tag ID is required' });
    }

    // Verify tag belongs to user
    const tag = db.prepare('SELECT * FROM user_tags WHERE id = ? AND user_id = ?').get(tagId, req.user.id);
    if (!tag) {
      return res.status(404).json({ success: false, error: 'Tag not found' });
    }

    // Check if already tagged
    const existing = db.prepare('SELECT id FROM question_tags WHERE user_id = ? AND question_id = ? AND tag_id = ?').get(
      req.user.id, questionId, tagId
    );
    if (existing) {
      return res.status(400).json({ success: false, error: 'Question already has this tag' });
    }

    db.prepare('INSERT INTO question_tags (user_id, question_id, tag_id) VALUES (?, ?, ?)').run(
      req.user.id, questionId, tagId
    );

    res.json({ success: true, message: 'Tag added to question' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Remove tag from a question
router.delete('/question/:questionId/:tagId', (req, res) => {
  try {
    const { questionId, tagId } = req.params;

    db.prepare('DELETE FROM question_tags WHERE user_id = ? AND question_id = ? AND tag_id = ?').run(
      req.user.id, questionId, tagId
    );

    res.json({ success: true, message: 'Tag removed from question' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get questions by tag
router.get('/:tagId/questions', (req, res) => {
  try {
    const { tagId } = req.params;

    const tag = db.prepare('SELECT * FROM user_tags WHERE id = ? AND user_id = ?').get(tagId, req.user.id);
    if (!tag) {
      return res.status(404).json({ success: false, error: 'Tag not found' });
    }

    const questions = db.prepare(`
      SELECT q.* FROM questions q
      JOIN question_tags qt ON q.id = qt.question_id
      WHERE qt.user_id = ? AND qt.tag_id = ?
    `).all(req.user.id, tagId);

    res.json({ success: true, data: questions, tag });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
