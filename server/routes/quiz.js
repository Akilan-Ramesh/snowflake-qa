import express from 'express';
import db from '../database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Get categories (public)
router.get('/categories', (req, res) => {
  try {
    const categories = db.prepare('SELECT name FROM categories ORDER BY name').all();
    res.json({ success: true, data: categories.map(c => c.name) });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get questions for quiz (authenticated users) - with difficulty filter and multiple categories
router.get('/questions', authenticateToken, (req, res) => {
  try {
    const { category, categories, difficulty, limit = 10 } = req.query;

    let query = 'SELECT id, question_text, question_type, category, difficulty FROM questions WHERE 1=1';
    const params = [];

    // Support both single category and multiple categories
    if (categories) {
      const categoryList = categories.split(',').map(c => c.trim());
      const placeholders = categoryList.map(() => '?').join(',');
      query += ` AND category IN (${placeholders})`;
      params.push(...categoryList);
    } else if (category) {
      query += ' AND category = ?';
      params.push(category);
    }

    if (difficulty) {
      query += ' AND difficulty = ?';
      params.push(difficulty);
    }

    query += ' ORDER BY RANDOM() LIMIT ?';
    params.push(parseInt(limit));

    const questions = db.prepare(query).all(...params);

    // Get options for each question (without revealing correct answers for quiz mode)
    const getOptions = db.prepare('SELECT id, option_text FROM options WHERE question_id = ?');
    const questionsWithOptions = questions.map(q => ({
      ...q,
      options: getOptions.all(q.id)
    }));

    res.json({ success: true, data: questionsWithOptions, total: questionsWithOptions.length });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Check single answer for practice mode (reveals answer immediately)
router.post('/check-answer', authenticateToken, (req, res) => {
  try {
    const { questionId, selectedOptionIds } = req.body;

    if (!questionId) {
      return res.status(400).json({ success: false, error: 'Question ID required' });
    }

    const question = db.prepare('SELECT * FROM questions WHERE id = ?').get(questionId);
    if (!question) {
      return res.status(404).json({ success: false, error: 'Question not found' });
    }

    const correctOptions = db.prepare('SELECT id FROM options WHERE question_id = ? AND is_correct = 1').all(questionId);
    const correctOptionIds = correctOptions.map(o => o.id);
    const selected = selectedOptionIds || [];

    const isCorrect =
      correctOptionIds.length === selected.length &&
      correctOptionIds.every(id => selected.includes(id));

    // Get all options with correct answers revealed
    const options = db.prepare('SELECT * FROM options WHERE question_id = ?').all(questionId);

    res.json({
      success: true,
      data: {
        isCorrect,
        correctOptionIds,
        selectedOptionIds: selected,
        explanation: question.explanation,
        options
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Submit quiz answers
router.post('/submit', authenticateToken, (req, res) => {
  try {
    const { answers } = req.body; // Array of { questionId, selectedOptionIds }

    if (!answers || !Array.isArray(answers)) {
      return res.status(400).json({ success: false, error: 'Answers array required' });
    }

    let correct = 0;
    const results = [];

    for (const answer of answers) {
      const question = db.prepare('SELECT * FROM questions WHERE id = ?').get(answer.questionId);
      if (!question) continue;

      const correctOptions = db.prepare('SELECT id FROM options WHERE question_id = ? AND is_correct = 1').all(answer.questionId);
      const correctOptionIds = correctOptions.map(o => o.id);
      const selectedIds = answer.selectedOptionIds || [];

      const isCorrect =
        correctOptionIds.length === selectedIds.length &&
        correctOptionIds.every(id => selectedIds.includes(id));

      if (isCorrect) correct++;

      // Get all options with correct answers revealed
      const options = db.prepare('SELECT * FROM options WHERE question_id = ?').all(answer.questionId);

      results.push({
        questionId: answer.questionId,
        questionText: question.question_text,
        isCorrect,
        correctOptionIds,
        selectedOptionIds: selectedIds,
        explanation: question.explanation,
        options
      });
    }

    const total = answers.length;
    const score = total > 0 ? Math.round((correct / total) * 100) : 0;

    // Save quiz attempt
    const attemptResult = db.prepare(`
      INSERT INTO quiz_attempts (user_id, score, total_questions) VALUES (?, ?, ?)
    `).run(req.user.id, score, total);

    const attemptId = attemptResult.lastInsertRowid;

    // Save individual answers
    const insertAnswer = db.prepare(`
      INSERT INTO user_answers (attempt_id, question_id, is_correct) VALUES (?, ?, ?)
    `);
    for (const result of results) {
      insertAnswer.run(attemptId, result.questionId, result.isCorrect ? 1 : 0);
    }

    res.json({
      success: true,
      data: { attemptId, score, correct, total, results },
      message: 'Quiz submitted successfully'
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get user's quiz history
router.get('/history', authenticateToken, (req, res) => {
  try {
    const attempts = db.prepare(`
      SELECT * FROM quiz_attempts
      WHERE user_id = ?
      ORDER BY completed_at DESC
      LIMIT 20
    `).all(req.user.id);

    res.json({ success: true, data: attempts });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get user stats
router.get('/stats', authenticateToken, (req, res) => {
  try {
    const totalAttempts = db.prepare('SELECT COUNT(*) as count FROM quiz_attempts WHERE user_id = ?').get(req.user.id).count;
    const avgScore = db.prepare('SELECT AVG(score) as avg FROM quiz_attempts WHERE user_id = ?').get(req.user.id).avg || 0;
    const bestScore = db.prepare('SELECT MAX(score) as max FROM quiz_attempts WHERE user_id = ?').get(req.user.id).max || 0;

    res.json({
      success: true,
      data: {
        totalAttempts,
        averageScore: Math.round(avgScore),
        bestScore
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
