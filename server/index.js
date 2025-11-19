const express = require('express');
const cors = require('cors');
const cron = require('node-cron');
const path = require('path');
require('dotenv').config();

const db = require('./database');
const { prioritizeTasks, getTaskBreakdown } = require('./llm');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Serve static files from React app in production
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../client/build')));
}

// ============ PROJECTS ROUTES ============

// Get all projects
app.get('/api/projects', (req, res) => {
  try {
    const projects = db.prepare('SELECT * FROM projects ORDER BY priority DESC, created_at DESC').all();
    res.json(projects);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create project
app.post('/api/projects', async (req, res) => {
  try {
    const { name, description, priority, auto_generate_tasks } = req.body;

    const result = db.prepare(
      'INSERT INTO projects (name, description, priority) VALUES (?, ?, ?)'
    ).run(name, description || '', priority || 0);

    const projectId = result.lastInsertRowid;

    // Auto-generate tasks using LLM if requested
    if (auto_generate_tasks) {
      const tasks = await getTaskBreakdown(name, description);

      const insertTask = db.prepare(
        'INSERT INTO tasks (project_id, title, description, time_estimate, impact_score, dependencies) VALUES (?, ?, ?, ?, ?, ?)'
      );

      for (const task of tasks) {
        insertTask.run(
          projectId,
          task.title,
          task.description,
          task.time_estimate,
          task.impact_score,
          task.dependencies
        );
      }
    }

    const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(projectId);
    res.json(project);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update project
app.put('/api/projects/:id', (req, res) => {
  try {
    const { name, description, priority } = req.body;
    db.prepare(
      'UPDATE projects SET name = ?, description = ?, priority = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
    ).run(name, description, priority, req.params.id);

    const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id);
    res.json(project);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete project
app.delete('/api/projects/:id', (req, res) => {
  try {
    db.prepare('DELETE FROM projects WHERE id = ?').run(req.params.id);
    res.json({ message: 'Project deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ TASKS ROUTES ============

// Get all tasks (optionally filter by project)
app.get('/api/tasks', (req, res) => {
  try {
    const { project_id, status, is_signal } = req.query;
    let query = 'SELECT * FROM tasks WHERE 1=1';
    const params = [];

    if (project_id) {
      query += ' AND project_id = ?';
      params.push(project_id);
    }
    if (status) {
      query += ' AND status = ?';
      params.push(status);
    }
    if (is_signal !== undefined) {
      query += ' AND is_signal = ?';
      params.push(is_signal === 'true' ? 1 : 0);
    }

    query += ' ORDER BY is_signal DESC, priority DESC, deadline ASC';

    const tasks = db.prepare(query).all(...params);
    res.json(tasks);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create task
app.post('/api/tasks', (req, res) => {
  try {
    const {
      project_id,
      title,
      description,
      priority,
      deadline,
      impact_score,
      revenue_potential,
      time_estimate,
      dependencies
    } = req.body;

    const result = db.prepare(
      `INSERT INTO tasks (
        project_id, title, description, priority, deadline,
        impact_score, revenue_potential, time_estimate, dependencies
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      project_id || null,
      title,
      description || '',
      priority || 0,
      deadline || null,
      impact_score || 0,
      revenue_potential || 0,
      time_estimate || null,
      dependencies || ''
    );

    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(result.lastInsertRowid);
    res.json(task);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update task
app.put('/api/tasks/:id', (req, res) => {
  try {
    const {
      title,
      description,
      status,
      priority,
      is_signal,
      deadline,
      impact_score,
      revenue_potential,
      time_estimate,
      dependencies
    } = req.body;

    const updates = [];
    const params = [];

    if (title !== undefined) { updates.push('title = ?'); params.push(title); }
    if (description !== undefined) { updates.push('description = ?'); params.push(description); }
    if (status !== undefined) {
      updates.push('status = ?');
      params.push(status);
      if (status === 'completed') {
        updates.push('completed_at = CURRENT_TIMESTAMP');
      }
    }
    if (priority !== undefined) { updates.push('priority = ?'); params.push(priority); }
    if (is_signal !== undefined) { updates.push('is_signal = ?'); params.push(is_signal ? 1 : 0); }
    if (deadline !== undefined) { updates.push('deadline = ?'); params.push(deadline); }
    if (impact_score !== undefined) { updates.push('impact_score = ?'); params.push(impact_score); }
    if (revenue_potential !== undefined) { updates.push('revenue_potential = ?'); params.push(revenue_potential); }
    if (time_estimate !== undefined) { updates.push('time_estimate = ?'); params.push(time_estimate); }
    if (dependencies !== undefined) { updates.push('dependencies = ?'); params.push(dependencies); }

    updates.push('updated_at = CURRENT_TIMESTAMP');
    params.push(req.params.id);

    db.prepare(`UPDATE tasks SET ${updates.join(', ')} WHERE id = ?`).run(...params);

    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
    res.json(task);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete task
app.delete('/api/tasks/:id', (req, res) => {
  try {
    db.prepare('DELETE FROM tasks WHERE id = ?').run(req.params.id);
    res.json({ message: 'Task deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ SIGNAL/NOISE PRIORITIZATION ============

// Run daily reconciliation
app.post('/api/reconcile', async (req, res) => {
  try {
    const prefs = db.prepare('SELECT * FROM user_preferences WHERE id = 1').get();
    const today = new Date().toLocaleDateString('en-US', { weekday: 'long' });

    const themeMap = {
      'Monday': prefs.day_theme_monday,
      'Tuesday': prefs.day_theme_tuesday,
      'Wednesday': prefs.day_theme_wednesday,
      'Thursday': prefs.day_theme_thursday,
      'Friday': prefs.day_theme_friday,
      'Saturday': prefs.day_theme_saturday,
      'Sunday': prefs.day_theme_sunday
    };

    const todayTheme = themeMap[today];

    // Get all pending tasks
    const tasks = db.prepare(
      "SELECT * FROM tasks WHERE status != 'completed' ORDER BY deadline ASC"
    ).all();

    if (tasks.length === 0) {
      return res.json({ message: 'No tasks to reconcile' });
    }

    // Call LLM to prioritize
    const prioritization = await prioritizeTasks(tasks, todayTheme);

    // Update tasks based on LLM response
    if (prioritization.signal_tasks) {
      // Reset all tasks to non-signal first
      db.prepare('UPDATE tasks SET is_signal = 0').run();

      // Mark signal tasks
      for (const signalTask of prioritization.signal_tasks) {
        db.prepare('UPDATE tasks SET is_signal = 1, priority = 100 WHERE id = ?')
          .run(signalTask.task_id);
      }

      // Update noise tasks priorities
      if (prioritization.noise_tasks) {
        for (const noiseTask of prioritization.noise_tasks) {
          const priority = noiseTask.suggested_priority || 0;
          db.prepare('UPDATE tasks SET priority = ? WHERE id = ?')
            .run(priority, noiseTask.task_id);
        }
      }
    }

    // Save reconciliation record
    const dateStr = new Date().toISOString().split('T')[0];
    db.prepare(
      'INSERT OR REPLACE INTO daily_reconciliations (date, signal_tasks, noise_tasks, llm_rationale) VALUES (?, ?, ?, ?)'
    ).run(
      dateStr,
      JSON.stringify(prioritization.signal_tasks || []),
      JSON.stringify(prioritization.noise_tasks || []),
      JSON.stringify(prioritization)
    );

    res.json(prioritization);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get today's reconciliation
app.get('/api/reconcile/today', (req, res) => {
  try {
    const dateStr = new Date().toISOString().split('T')[0];
    const reconciliation = db.prepare(
      'SELECT * FROM daily_reconciliations WHERE date = ?'
    ).get(dateStr);

    if (reconciliation) {
      reconciliation.signal_tasks = JSON.parse(reconciliation.signal_tasks);
      reconciliation.noise_tasks = JSON.parse(reconciliation.noise_tasks || '[]');
      reconciliation.llm_rationale = JSON.parse(reconciliation.llm_rationale || '{}');
    }

    res.json(reconciliation || null);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ USER PREFERENCES ============

// Get preferences
app.get('/api/preferences', (req, res) => {
  try {
    const prefs = db.prepare('SELECT * FROM user_preferences WHERE id = 1').get();
    res.json(prefs);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update preferences
app.put('/api/preferences', (req, res) => {
  try {
    const fields = Object.keys(req.body).filter(key => key !== 'id');
    const updates = fields.map(field => `${field} = ?`).join(', ');
    const values = fields.map(field => req.body[field]);
    values.push(1); // id

    db.prepare(
      `UPDATE user_preferences SET ${updates}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`
    ).run(...values);

    const prefs = db.prepare('SELECT * FROM user_preferences WHERE id = 1').get();
    res.json(prefs);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ DASHBOARD STATS ============

app.get('/api/stats', (req, res) => {
  try {
    const stats = {
      total_projects: db.prepare('SELECT COUNT(*) as count FROM projects').get().count,
      total_tasks: db.prepare('SELECT COUNT(*) as count FROM tasks').get().count,
      signal_tasks: db.prepare('SELECT COUNT(*) as count FROM tasks WHERE is_signal = 1').get().count,
      completed_tasks: db.prepare("SELECT COUNT(*) as count FROM tasks WHERE status = 'completed'").get().count,
      pending_tasks: db.prepare("SELECT COUNT(*) as count FROM tasks WHERE status = 'pending'").get().count
    };
    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ PRODUCTION ROUTE ============

if (process.env.NODE_ENV === 'production') {
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../client/build/index.html'));
  });
}

// ============ SCHEDULED JOBS ============

// Auto-reconcile every day at 6 AM
cron.schedule('0 6 * * *', async () => {
  console.log('Running automatic daily reconciliation...');
  try {
    const prefs = db.prepare('SELECT * FROM user_preferences WHERE id = 1').get();
    const today = new Date().toLocaleDateString('en-US', { weekday: 'long' });

    const themeMap = {
      'Monday': prefs.day_theme_monday,
      'Tuesday': prefs.day_theme_tuesday,
      'Wednesday': prefs.day_theme_wednesday,
      'Thursday': prefs.day_theme_thursday,
      'Friday': prefs.day_theme_friday,
      'Saturday': prefs.day_theme_saturday,
      'Sunday': prefs.day_theme_sunday
    };

    const todayTheme = themeMap[today];

    const tasks = db.prepare(
      "SELECT * FROM tasks WHERE status != 'completed' ORDER BY deadline ASC"
    ).all();

    if (tasks.length > 0) {
      const prioritization = await prioritizeTasks(tasks, todayTheme);

      if (prioritization.signal_tasks) {
        db.prepare('UPDATE tasks SET is_signal = 0').run();

        for (const signalTask of prioritization.signal_tasks) {
          db.prepare('UPDATE tasks SET is_signal = 1, priority = 100 WHERE id = ?')
            .run(signalTask.task_id);
        }
      }

      console.log('Daily reconciliation completed successfully');
    }
  } catch (error) {
    console.error('Auto-reconciliation error:', error);
  }
});

// ============ START SERVER ============

// Ensure data directory exists
const fs = require('fs');
const dataDir = path.join(__dirname, '../data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

app.listen(PORT, () => {
  console.log(`🚀 Signal-to-Noise Ratio API running on port ${PORT}`);
  console.log(`📊 Database initialized`);
  console.log(`🤖 LLM provider: ${process.env.LLM_PROVIDER || 'anthropic'}`);
});

module.exports = app;
