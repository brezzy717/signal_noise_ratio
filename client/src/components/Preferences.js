import React, { useState, useEffect } from 'react';
import { getPreferences, updatePreferences } from '../api';

function Preferences() {
  const [preferences, setPreferences] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    loadPreferences();
  }, []);

  const loadPreferences = async () => {
    try {
      setLoading(true);
      const res = await getPreferences();
      setPreferences(res.data);
      setLoading(false);
    } catch (error) {
      console.error('Error loading preferences:', error);
      setError('Failed to load preferences');
      setLoading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError('');
      setSuccess('');
      await updatePreferences(preferences);
      setSuccess('Preferences saved successfully!');
      setSaving(false);
    } catch (error) {
      console.error('Error saving preferences:', error);
      setError('Failed to save preferences');
      setSaving(false);
    }
  };

  const updatePref = (key, value) => {
    setPreferences({ ...preferences, [key]: value });
  };

  if (loading) {
    return <div className="loading">Loading preferences...</div>;
  }

  return (
    <div className="preferences">
      <div className="card">
        <h2>Settings & Preferences</h2>
        <p style={{ marginTop: '0.5rem', color: '#718096' }}>
          Customize your productivity system
        </p>
      </div>

      {error && <div className="error">{error}</div>}
      {success && <div className="success">{success}</div>}

      <form onSubmit={handleSave}>
        <div className="card">
          <h3>📅 Day Themes</h3>
          <p style={{ color: '#718096', marginBottom: '1rem' }}>
            Theme your days to focus on specific types of work
          </p>

          <div className="grid-2">
            <div className="input-group">
              <label>Monday</label>
              <input
                type="text"
                value={preferences.day_theme_monday}
                onChange={(e) => updatePref('day_theme_monday', e.target.value)}
                placeholder="e.g., Money"
              />
            </div>

            <div className="input-group">
              <label>Tuesday</label>
              <input
                type="text"
                value={preferences.day_theme_tuesday}
                onChange={(e) => updatePref('day_theme_tuesday', e.target.value)}
                placeholder="e.g., Content"
              />
            </div>

            <div className="input-group">
              <label>Wednesday</label>
              <input
                type="text"
                value={preferences.day_theme_wednesday}
                onChange={(e) => updatePref('day_theme_wednesday', e.target.value)}
                placeholder="e.g., Admin"
              />
            </div>

            <div className="input-group">
              <label>Thursday</label>
              <input
                type="text"
                value={preferences.day_theme_thursday}
                onChange={(e) => updatePref('day_theme_thursday', e.target.value)}
                placeholder="e.g., Partnerships"
              />
            </div>

            <div className="input-group">
              <label>Friday</label>
              <input
                type="text"
                value={preferences.day_theme_friday}
                onChange={(e) => updatePref('day_theme_friday', e.target.value)}
                placeholder="e.g., Strategy"
              />
            </div>

            <div className="input-group">
              <label>Saturday</label>
              <input
                type="text"
                value={preferences.day_theme_saturday}
                onChange={(e) => updatePref('day_theme_saturday', e.target.value)}
                placeholder="e.g., Learning"
              />
            </div>

            <div className="input-group">
              <label>Sunday</label>
              <input
                type="text"
                value={preferences.day_theme_sunday}
                onChange={(e) => updatePref('day_theme_sunday', e.target.value)}
                placeholder="e.g., Planning"
              />
            </div>
          </div>
        </div>

        <div className="card">
          <h3>⚡ Signal Task Settings</h3>

          <div className="input-group">
            <label>Maximum Signal Tasks Per Day (3-5 recommended)</label>
            <input
              type="number"
              min="1"
              max="10"
              value={preferences.max_signal_tasks}
              onChange={(e) => updatePref('max_signal_tasks', parseInt(e.target.value))}
            />
            <small style={{ color: '#718096', display: 'block', marginTop: '0.5rem' }}>
              Focus on fewer high-impact tasks to avoid burnout
            </small>
          </div>
        </div>

        <div className="card">
          <h3>⏰ Work Hours</h3>

          <div className="grid-2">
            <div className="input-group">
              <label>Work Day Starts</label>
              <input
                type="time"
                value={preferences.work_hours_start}
                onChange={(e) => updatePref('work_hours_start', e.target.value)}
              />
            </div>

            <div className="input-group">
              <label>Work Day Ends</label>
              <input
                type="time"
                value={preferences.work_hours_end}
                onChange={(e) => updatePref('work_hours_end', e.target.value)}
              />
            </div>
          </div>

          <div className="input-group">
            <label>White Space Percentage</label>
            <input
              type="range"
              min="0"
              max="50"
              value={preferences.white_space_percentage}
              onChange={(e) => updatePref('white_space_percentage', parseInt(e.target.value))}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.5rem' }}>
              <span style={{ color: '#718096', fontSize: '0.875rem' }}>
                {preferences.white_space_percentage}% unscheduled time
              </span>
              <span style={{ color: '#718096', fontSize: '0.875rem' }}>
                "Schedule white space if you're booked solid, you're not leading—you're reacting"
              </span>
            </div>
          </div>
        </div>

        <div className="card">
          <h3>🤖 AI Provider</h3>

          <div className="input-group">
            <label>LLM Provider</label>
            <select
              value={preferences.llm_provider}
              onChange={(e) => updatePref('llm_provider', e.target.value)}
            >
              <option value="anthropic">Anthropic (Claude)</option>
              <option value="openai">OpenAI (GPT-4)</option>
            </select>
            <small style={{ color: '#718096', display: 'block', marginTop: '0.5rem' }}>
              Make sure the corresponding API key is set in the .env file
            </small>
          </div>
        </div>

        <div className="card">
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : '💾 Save Preferences'}
          </button>
        </div>
      </form>

      <div className="card" style={{ background: '#fffaf0', border: '2px solid #f6ad55' }}>
        <h3>💡 Productivity Tips</h3>
        <ul style={{ marginTop: '1rem', paddingLeft: '1.5rem' }}>
          <li style={{ marginBottom: '0.5rem' }}>Keep your signal tasks to 3-5 per day maximum</li>
          <li style={{ marginBottom: '0.5rem' }}>Use day themes to batch similar types of work</li>
          <li style={{ marginBottom: '0.5rem' }}>Schedule white space for unexpected opportunities</li>
          <li style={{ marginBottom: '0.5rem' }}>Review your signal/noise ratio daily</li>
          <li style={{ marginBottom: '0.5rem' }}>Don't confuse motion with progress—focus on what matters</li>
        </ul>
      </div>
    </div>
  );
}

export default Preferences;
