import React, { useState, useEffect } from 'react';
import { getStats, getTasks, runReconciliation, getTodayReconciliation, getPreferences } from '../api';
import { format } from 'date-fns';

function Dashboard() {
  const [stats, setStats] = useState(null);
  const [signalTasks, setSignalTasks] = useState([]);
  const [noiseTasks, setNoiseTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reconciling, setReconciling] = useState(false);
  const [reconciliation, setReconciliation] = useState(null);
  const [todayTheme, setTodayTheme] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      setLoading(true);
      const [statsRes, signalRes, noiseRes, reconRes, prefsRes] = await Promise.all([
        getStats(),
        getTasks({ is_signal: 'true', status: 'pending' }),
        getTasks({ is_signal: 'false', status: 'pending' }),
        getTodayReconciliation(),
        getPreferences()
      ]);

      setStats(statsRes.data);
      setSignalTasks(signalRes.data);
      setNoiseTasks(noiseRes.data);
      setReconciliation(reconRes.data);

      // Get today's theme
      const today = new Date().toLocaleDateString('en-US', { weekday: 'long' });
      const themeMap = {
        'Monday': prefsRes.data.day_theme_monday,
        'Tuesday': prefsRes.data.day_theme_tuesday,
        'Wednesday': prefsRes.data.day_theme_wednesday,
        'Thursday': prefsRes.data.day_theme_thursday,
        'Friday': prefsRes.data.day_theme_friday,
        'Saturday': prefsRes.data.day_theme_saturday,
        'Sunday': prefsRes.data.day_theme_sunday
      };
      setTodayTheme(themeMap[today]);

      setLoading(false);
    } catch (error) {
      console.error('Error loading dashboard:', error);
      setError('Failed to load dashboard');
      setLoading(false);
    }
  };

  const handleReconcile = async () => {
    try {
      setReconciling(true);
      setError('');
      const res = await runReconciliation();
      setReconciliation(res.data);
      setSuccess('Daily reconciliation completed! Tasks have been prioritized.');
      await loadDashboard();
      setReconciling(false);
    } catch (error) {
      console.error('Error reconciling:', error);
      setError('Failed to run reconciliation: ' + error.message);
      setReconciling(false);
    }
  };

  if (loading) {
    return <div className="loading">Loading dashboard...</div>;
  }

  return (
    <div className="dashboard">
      <div className="card">
        <h2>Today's Focus: {todayTheme}</h2>
        <p>{format(new Date(), 'EEEE, MMMM d, yyyy')}</p>
      </div>

      {error && <div className="error">{error}</div>}
      {success && <div className="success">{success}</div>}

      <div className="stats-grid">
        <div className="stat-card">
          <h3>{stats?.total_projects || 0}</h3>
          <p>Active Projects</p>
        </div>
        <div className="stat-card">
          <h3>{stats?.signal_tasks || 0}</h3>
          <p>Signal Tasks</p>
        </div>
        <div className="stat-card">
          <h3>{stats?.pending_tasks || 0}</h3>
          <p>Pending Tasks</p>
        </div>
        <div className="stat-card">
          <h3>{stats?.completed_tasks || 0}</h3>
          <p>Completed</p>
        </div>
      </div>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2>Daily Reconciliation</h2>
          <button
            className="btn btn-primary"
            onClick={handleReconcile}
            disabled={reconciling}
          >
            {reconciling ? 'Reconciling...' : '🤖 Run AI Reconciliation'}
          </button>
        </div>
        <p style={{ marginTop: '0.5rem', color: '#718096' }}>
          Let AI analyze your tasks and separate signal from noise
        </p>
      </div>

      <div className="card">
        <h2>⚡ SIGNAL Tasks (Must Do in Next 18 Hours)</h2>
        {signalTasks.length === 0 ? (
          <p style={{ color: '#718096' }}>No signal tasks yet. Run reconciliation to prioritize your tasks.</p>
        ) : (
          <ul className="task-list">
            {signalTasks.map(task => (
              <li key={task.id} className="task-item signal">
                <div className="task-header">
                  <span className="task-title">{task.title}</span>
                  <span className="badge badge-signal">SIGNAL</span>
                </div>
                {task.description && <p>{task.description}</p>}
                <div className="task-meta">
                  {task.deadline && <span>📅 {format(new Date(task.deadline), 'MMM d, yyyy')}</span>}
                  {task.impact_score > 0 && <span>💪 Impact: {task.impact_score}/10</span>}
                  {task.time_estimate && <span>⏱️ {task.time_estimate}h</span>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {reconciliation && reconciliation.llm_rationale && (
        <div className="card">
          <h2>💡 AI Insights</h2>
          {reconciliation.llm_rationale.clarifying_questions && (
            <div style={{ marginBottom: '1rem' }}>
              <h3>Questions to Consider:</h3>
              <ul>
                {reconciliation.llm_rationale.clarifying_questions.map((q, i) => (
                  <li key={i} style={{ marginBottom: '0.5rem', color: '#4a5568' }}>{q}</li>
                ))}
              </ul>
            </div>
          )}
          {reconciliation.llm_rationale.productivity_suggestions && (
            <div>
              <h3>Productivity Suggestions:</h3>
              <ul>
                {reconciliation.llm_rationale.productivity_suggestions.map((s, i) => (
                  <li key={i} style={{ marginBottom: '0.5rem', color: '#4a5568' }}>{s}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      <div className="card">
        <h2>🔇 NOISE Tasks (Lower Priority)</h2>
        {noiseTasks.length === 0 ? (
          <p style={{ color: '#718096' }}>No noise tasks</p>
        ) : (
          <ul className="task-list">
            {noiseTasks.slice(0, 10).map(task => (
              <li key={task.id} className="task-item noise">
                <div className="task-header">
                  <span className="task-title">{task.title}</span>
                  <span className="badge badge-noise">NOISE</span>
                </div>
                {task.description && <p>{task.description}</p>}
                <div className="task-meta">
                  {task.deadline && <span>📅 {format(new Date(task.deadline), 'MMM d, yyyy')}</span>}
                </div>
              </li>
            ))}
          </ul>
        )}
        {noiseTasks.length > 10 && (
          <p style={{ color: '#718096', marginTop: '1rem' }}>
            ...and {noiseTasks.length - 10} more tasks
          </p>
        )}
      </div>
    </div>
  );
}

export default Dashboard;
