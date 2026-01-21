import Database from 'better-sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import bcrypt from 'bcryptjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const db = new Database(join(__dirname, '../data.db'));

// Initialize database tables
export function initializeDatabase() {
  // Users table with email verification
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT DEFAULT 'user' CHECK(role IN ('user', 'admin')),
      email_verified INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Email verification codes
  db.exec(`
    CREATE TABLE IF NOT EXISTS verification_codes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL,
      code TEXT NOT NULL,
      expires_at DATETIME NOT NULL,
      used INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // User personal tags/categories (Completed, Memorization, etc.)
  db.exec(`
    CREATE TABLE IF NOT EXISTS user_tags (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      color TEXT DEFAULT '#6B7280',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE(user_id, name)
    )
  `);

  // Junction table for questions and user tags
  db.exec(`
    CREATE TABLE IF NOT EXISTS question_tags (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      question_id INTEGER NOT NULL,
      tag_id INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE,
      FOREIGN KEY (tag_id) REFERENCES user_tags(id) ON DELETE CASCADE,
      UNIQUE(user_id, question_id, tag_id)
    )
  `);

  // Questions table
  db.exec(`
    CREATE TABLE IF NOT EXISTS questions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      question_text TEXT NOT NULL,
      question_type TEXT DEFAULT 'single' CHECK(question_type IN ('single', 'multiple')),
      category TEXT NOT NULL,
      explanation TEXT,
      difficulty TEXT DEFAULT 'medium' CHECK(difficulty IN ('easy', 'medium', 'hard')),
      created_by INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (created_by) REFERENCES users(id)
    )
  `);

  // Options table
  db.exec(`
    CREATE TABLE IF NOT EXISTS options (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      question_id INTEGER NOT NULL,
      option_text TEXT NOT NULL,
      is_correct INTEGER DEFAULT 0,
      FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE
    )
  `);

  // Categories table
  db.exec(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL
    )
  `);

  // User quiz attempts
  db.exec(`
    CREATE TABLE IF NOT EXISTS quiz_attempts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      score INTEGER,
      total_questions INTEGER,
      completed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);

  // User answers
  db.exec(`
    CREATE TABLE IF NOT EXISTS user_answers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      attempt_id INTEGER NOT NULL,
      question_id INTEGER NOT NULL,
      is_correct INTEGER DEFAULT 0,
      FOREIGN KEY (attempt_id) REFERENCES quiz_attempts(id) ON DELETE CASCADE,
      FOREIGN KEY (question_id) REFERENCES questions(id)
    )
  `);

  // Create default admin if not exists (admin is pre-verified)
  const adminExists = db.prepare('SELECT id FROM users WHERE username = ?').get('admin');
  if (!adminExists) {
    const hashedPassword = bcrypt.hashSync('admin123', 10);
    db.prepare('INSERT INTO users (username, email, password, role, email_verified) VALUES (?, ?, ?, ?, ?)').run(
      'admin',
      'admin@snowflake-qa.local',
      hashedPassword,
      'admin',
      1
    );
    console.log('Default admin created: username=admin, password=admin123');
  }

  // Insert default categories
  const defaultCategories = [
    'Architecture and Concepts',
    'Virtual Warehouses',
    'Data Loading and Unloading',
    'SQL and Query Performance',
    'Security and Access Control',
    'Data Sharing',
    'Time Travel and Fail-safe',
    'Streams and Tasks',
    'Stored Procedures and UDFs',
    'Account and Resource Management'
  ];

  const insertCategory = db.prepare('INSERT OR IGNORE INTO categories (name) VALUES (?)');
  for (const cat of defaultCategories) {
    insertCategory.run(cat);
  }

  // Insert sample questions if none exist
  const questionCount = db.prepare('SELECT COUNT(*) as count FROM questions').get();
  if (questionCount.count === 0) {
    insertSampleQuestions();
  }

  console.log('Database initialized successfully');
}

function insertSampleQuestions() {
  const adminUser = db.prepare('SELECT id FROM users WHERE username = ?').get('admin');
  const adminId = adminUser?.id || 1;

  const sampleQuestions = [
    {
      text: 'Which Snowflake edition provides the Time Travel feature with up to 90 days of retention?',
      type: 'single',
      category: 'Architecture and Concepts',
      explanation: 'Enterprise Edition and higher provide Time Travel with up to 90 days of data retention.',
      difficulty: 'medium',
      options: [
        { text: 'Standard Edition', correct: false },
        { text: 'Enterprise Edition', correct: true },
        { text: 'Business Critical Edition', correct: false },
        { text: 'Virtual Private Snowflake', correct: false }
      ]
    },
    {
      text: 'What are the three main architectural layers in Snowflake?',
      type: 'multiple',
      category: 'Architecture and Concepts',
      explanation: 'Snowflake has three layers: Database Storage, Query Processing (Virtual Warehouses), and Cloud Services.',
      difficulty: 'easy',
      options: [
        { text: 'Database Storage', correct: true },
        { text: 'Query Processing (Virtual Warehouses)', correct: true },
        { text: 'Cloud Services', correct: true },
        { text: 'Network Layer', correct: false }
      ]
    },
    {
      text: 'What is the default auto-suspend time for a virtual warehouse?',
      type: 'single',
      category: 'Virtual Warehouses',
      explanation: 'The default auto-suspend time is 10 minutes.',
      difficulty: 'easy',
      options: [
        { text: '5 minutes', correct: false },
        { text: '10 minutes', correct: true },
        { text: '15 minutes', correct: false },
        { text: 'Never', correct: false }
      ]
    },
    {
      text: 'Which command is used to load data from a stage into a Snowflake table?',
      type: 'single',
      category: 'Data Loading and Unloading',
      explanation: 'The COPY INTO command is used to load data from staged files into a table.',
      difficulty: 'easy',
      options: [
        { text: 'LOAD DATA', correct: false },
        { text: 'COPY INTO', correct: true },
        { text: 'INSERT FROM STAGE', correct: false },
        { text: 'IMPORT DATA', correct: false }
      ]
    },
    {
      text: 'Which Snowflake role is the most powerful system-defined role?',
      type: 'single',
      category: 'Security and Access Control',
      explanation: 'ACCOUNTADMIN is the most powerful role, combining SYSADMIN and SECURITYADMIN capabilities.',
      difficulty: 'easy',
      options: [
        { text: 'SYSADMIN', correct: false },
        { text: 'SECURITYADMIN', correct: false },
        { text: 'ACCOUNTADMIN', correct: true },
        { text: 'PUBLIC', correct: false }
      ]
    }
  ];

  const insertQuestion = db.prepare(`
    INSERT INTO questions (question_text, question_type, category, explanation, difficulty, created_by)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const insertOption = db.prepare(`
    INSERT INTO options (question_id, option_text, is_correct) VALUES (?, ?, ?)
  `);

  for (const q of sampleQuestions) {
    const result = insertQuestion.run(q.text, q.type, q.category, q.explanation, q.difficulty, adminId);
    const questionId = result.lastInsertRowid;
    for (const opt of q.options) {
      insertOption.run(questionId, opt.text, opt.correct ? 1 : 0);
    }
  }

  console.log('Sample questions inserted');
}

export default db;
