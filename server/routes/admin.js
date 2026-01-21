import express from 'express';
import db from '../database.js';
import { authenticateToken, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

// All admin routes require authentication and admin role
router.use(authenticateToken, requireAdmin);

// Get all questions with options (admin view)
router.get('/questions', (req, res) => {
  try {
    const { category, search } = req.query;

    let query = 'SELECT * FROM questions WHERE 1=1';
    const params = [];

    if (category) {
      query += ' AND category = ?';
      params.push(category);
    }
    if (search) {
      query += ' AND question_text LIKE ?';
      params.push(`%${search}%`);
    }

    query += ' ORDER BY created_at DESC';

    const questions = db.prepare(query).all(...params);

    // Get options for each question
    const getOptions = db.prepare('SELECT * FROM options WHERE question_id = ?');
    const questionsWithOptions = questions.map(q => ({
      ...q,
      options: getOptions.all(q.id)
    }));

    res.json({ success: true, data: questionsWithOptions, total: questionsWithOptions.length });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Create question
router.post('/questions', (req, res) => {
  try {
    const { questionText, questionType, category, explanation, difficulty, options } = req.body;

    // Validation
    if (!questionText || questionText.length < 10) {
      return res.status(400).json({ success: false, error: 'Question must be at least 10 characters' });
    }
    if (!options || options.length < 2) {
      return res.status(400).json({ success: false, error: 'At least 2 options required' });
    }
    if (!options.some(o => o.isCorrect)) {
      return res.status(400).json({ success: false, error: 'At least one correct answer required' });
    }

    // Insert question
    const result = db.prepare(`
      INSERT INTO questions (question_text, question_type, category, explanation, difficulty, created_by)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(questionText, questionType || 'single', category, explanation || '', difficulty || 'medium', req.user.id);

    const questionId = result.lastInsertRowid;

    // Insert options
    const insertOption = db.prepare('INSERT INTO options (question_id, option_text, is_correct) VALUES (?, ?, ?)');
    for (const opt of options) {
      insertOption.run(questionId, opt.text, opt.isCorrect ? 1 : 0);
    }

    // Add category if new
    db.prepare('INSERT OR IGNORE INTO categories (name) VALUES (?)').run(category);

    // Return created question with options
    const question = db.prepare('SELECT * FROM questions WHERE id = ?').get(questionId);
    const questionOptions = db.prepare('SELECT * FROM options WHERE question_id = ?').all(questionId);

    res.status(201).json({
      success: true,
      data: { ...question, options: questionOptions },
      message: 'Question created successfully'
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Update question
router.put('/questions/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { questionText, questionType, category, explanation, difficulty, options } = req.body;

    const existing = db.prepare('SELECT * FROM questions WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Question not found' });
    }

    // Update question
    db.prepare(`
      UPDATE questions SET
        question_text = ?,
        question_type = ?,
        category = ?,
        explanation = ?,
        difficulty = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      questionText || existing.question_text,
      questionType || existing.question_type,
      category || existing.category,
      explanation !== undefined ? explanation : existing.explanation,
      difficulty || existing.difficulty,
      id
    );

    // Update options if provided
    if (options && options.length > 0) {
      db.prepare('DELETE FROM options WHERE question_id = ?').run(id);
      const insertOption = db.prepare('INSERT INTO options (question_id, option_text, is_correct) VALUES (?, ?, ?)');
      for (const opt of options) {
        insertOption.run(id, opt.text, opt.isCorrect ? 1 : 0);
      }
    }

    // Add category if new
    if (category) {
      db.prepare('INSERT OR IGNORE INTO categories (name) VALUES (?)').run(category);
    }

    const question = db.prepare('SELECT * FROM questions WHERE id = ?').get(id);
    const questionOptions = db.prepare('SELECT * FROM options WHERE question_id = ?').all(id);

    res.json({
      success: true,
      data: { ...question, options: questionOptions },
      message: 'Question updated successfully'
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Delete question
router.delete('/questions/:id', (req, res) => {
  try {
    const { id } = req.params;

    const existing = db.prepare('SELECT * FROM questions WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Question not found' });
    }

    db.prepare('DELETE FROM questions WHERE id = ?').run(id);

    res.json({ success: true, message: 'Question deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get all users (admin only)
router.get('/users', (req, res) => {
  try {
    const users = db.prepare('SELECT id, username, email, role, created_at FROM users ORDER BY created_at DESC').all();
    res.json({ success: true, data: users });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Delete entire category and all its questions
router.delete('/categories/:name', (req, res) => {
  try {
    const { name } = req.params;
    const categoryName = decodeURIComponent(name);

    // Check if category exists
    const category = db.prepare('SELECT * FROM categories WHERE name = ?').get(categoryName);
    if (!category) {
      return res.status(404).json({ success: false, error: 'Category not found' });
    }

    // Get count of questions to be deleted
    const questionCount = db.prepare('SELECT COUNT(*) as count FROM questions WHERE category = ?').get(categoryName).count;

    // Delete all questions in this category (options will cascade delete)
    db.prepare('DELETE FROM questions WHERE category = ?').run(categoryName);

    // Delete the category
    db.prepare('DELETE FROM categories WHERE name = ?').run(categoryName);

    res.json({
      success: true,
      message: `Category "${categoryName}" and ${questionCount} questions deleted successfully`
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get category stats
router.get('/categories/stats', (req, res) => {
  try {
    const stats = db.prepare(`
      SELECT
        c.name,
        COUNT(q.id) as question_count,
        SUM(CASE WHEN q.difficulty = 'easy' THEN 1 ELSE 0 END) as easy_count,
        SUM(CASE WHEN q.difficulty = 'medium' THEN 1 ELSE 0 END) as medium_count,
        SUM(CASE WHEN q.difficulty = 'hard' THEN 1 ELSE 0 END) as hard_count
      FROM categories c
      LEFT JOIN questions q ON c.name = q.category
      GROUP BY c.name
      ORDER BY c.name
    `).all();

    res.json({ success: true, data: stats });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get dashboard stats
router.get('/stats', (req, res) => {
  try {
    const totalQuestions = db.prepare('SELECT COUNT(*) as count FROM questions').get().count;
    const totalUsers = db.prepare('SELECT COUNT(*) as count FROM users WHERE role = ?').get('user').count;
    const totalAttempts = db.prepare('SELECT COUNT(*) as count FROM quiz_attempts').get().count;
    const categories = db.prepare('SELECT COUNT(*) as count FROM categories').get().count;

    const recentAttempts = db.prepare(`
      SELECT qa.*, u.username
      FROM quiz_attempts qa
      JOIN users u ON qa.user_id = u.id
      ORDER BY qa.completed_at DESC
      LIMIT 5
    `).all();

    res.json({
      success: true,
      data: { totalQuestions, totalUsers, totalAttempts, categories, recentAttempts }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
