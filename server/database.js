const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, '../data/signal_noise.db'));

// Initialize database schema
function initDatabase() {
  // Projects table
  db.exec(`
    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      priority INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Tasks table
  db.exec(`
    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER,
      title TEXT NOT NULL,
      description TEXT,
      status TEXT DEFAULT 'pending',
      priority INTEGER DEFAULT 0,
      is_signal BOOLEAN DEFAULT 0,
      deadline DATETIME,
      impact_score INTEGER DEFAULT 0,
      revenue_potential REAL DEFAULT 0,
      time_estimate INTEGER,
      dependencies TEXT,
      completed_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    )
  `);

  // User preferences table
  db.exec(`
    CREATE TABLE IF NOT EXISTS user_preferences (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      day_theme_monday TEXT DEFAULT 'Money',
      day_theme_tuesday TEXT DEFAULT 'Content',
      day_theme_wednesday TEXT DEFAULT 'Admin',
      day_theme_thursday TEXT DEFAULT 'Partnerships',
      day_theme_friday TEXT DEFAULT 'Strategy',
      day_theme_saturday TEXT DEFAULT 'Learning',
      day_theme_sunday TEXT DEFAULT 'Planning',
      max_signal_tasks INTEGER DEFAULT 5,
      work_hours_start TEXT DEFAULT '09:00',
      work_hours_end TEXT DEFAULT '17:00',
      white_space_percentage INTEGER DEFAULT 20,
      llm_provider TEXT DEFAULT 'anthropic',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Daily reconciliations table (historical record)
  db.exec(`
    CREATE TABLE IF NOT EXISTS daily_reconciliations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date DATE NOT NULL UNIQUE,
      signal_tasks TEXT NOT NULL,
      noise_tasks TEXT,
      llm_rationale TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Insert default preferences if none exist
  const prefCount = db.prepare('SELECT COUNT(*) as count FROM user_preferences').get();
  if (prefCount.count === 0) {
    db.prepare(`
      INSERT INTO user_preferences (id) VALUES (1)
    `).run();
  }

  console.log('Database initialized successfully');
}

initDatabase();

module.exports = db;
