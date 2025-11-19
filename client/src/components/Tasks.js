import React, { useState, useEffect } from 'react';
import { getTasks, createTask, updateTask, deleteTask, getProjects } from '../api';
import { format } from 'date-fns';

function Tasks() {
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [newTask, setNewTask] = useState({
    project_id: '',
    title: '',
    description: '',
    deadline: '',
    impact_score: 5,
    revenue_potential: 0,
    time_estimate: 1,
    dependencies: '',
    status: 'pending'
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [tasksRes, projectsRes] = await Promise.all([
        getTasks(),
        getProjects()
      ]);
      setTasks(tasksRes.data);
      setProjects(projectsRes.data);
      setLoading(false);
    } catch (error) {
      console.error('Error loading data:', error);
      setError('Failed to load tasks');
      setLoading(false);
    }
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    try {
      setError('');
      await createTask(newTask);
      setShowModal(false);
      resetForm();
      await loadData();
    } catch (error) {
      console.error('Error creating task:', error);
      setError('Failed to create task');
    }
  };

  const handleUpdateTask = async (e) => {
    e.preventDefault();
    try {
      setError('');
      await updateTask(editingTask.id, newTask);
      setShowModal(false);
      setEditingTask(null);
      resetForm();
      await loadData();
    } catch (error) {
      console.error('Error updating task:', error);
      setError('Failed to update task');
    }
  };

  const handleDeleteTask = async (id) => {
    if (window.confirm('Are you sure you want to delete this task?')) {
      try {
        await deleteTask(id);
        await loadData();
      } catch (error) {
        console.error('Error deleting task:', error);
        setError('Failed to delete task');
      }
    }
  };

  const handleToggleComplete = async (task) => {
    try {
      const newStatus = task.status === 'completed' ? 'pending' : 'completed';
      await updateTask(task.id, { status: newStatus });
      await loadData();
    } catch (error) {
      console.error('Error updating task:', error);
      setError('Failed to update task');
    }
  };

  const openEditModal = (task) => {
    setEditingTask(task);
    setNewTask({
      project_id: task.project_id || '',
      title: task.title,
      description: task.description || '',
      deadline: task.deadline ? task.deadline.split('T')[0] : '',
      impact_score: task.impact_score || 5,
      revenue_potential: task.revenue_potential || 0,
      time_estimate: task.time_estimate || 1,
      dependencies: task.dependencies || '',
      status: task.status
    });
    setShowModal(true);
  };

  const resetForm = () => {
    setNewTask({
      project_id: '',
      title: '',
      description: '',
      deadline: '',
      impact_score: 5,
      revenue_potential: 0,
      time_estimate: 1,
      dependencies: '',
      status: 'pending'
    });
  };

  const getProjectName = (projectId) => {
    const project = projects.find(p => p.id === projectId);
    return project ? project.name : 'No Project';
  };

  const filteredTasks = tasks.filter(task => {
    if (filter === 'signal') return task.is_signal === 1;
    if (filter === 'noise') return task.is_signal === 0;
    if (filter === 'completed') return task.status === 'completed';
    if (filter === 'pending') return task.status === 'pending';
    return true;
  });

  if (loading) {
    return <div className="loading">Loading tasks...</div>;
  }

  return (
    <div className="tasks">
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h2>All Tasks</h2>
            <p style={{ marginTop: '0.5rem', color: '#718096' }}>
              Manage your tasks and track their priority
            </p>
          </div>
          <button className="btn btn-primary" onClick={() => { resetForm(); setEditingTask(null); setShowModal(true); }}>
            + Add Task
          </button>
        </div>

        <div style={{ marginTop: '1rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            className={`btn ${filter === 'all' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setFilter('all')}
          >
            All ({tasks.length})
          </button>
          <button
            className={`btn ${filter === 'signal' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setFilter('signal')}
          >
            Signal ({tasks.filter(t => t.is_signal === 1).length})
          </button>
          <button
            className={`btn ${filter === 'noise' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setFilter('noise')}
          >
            Noise ({tasks.filter(t => t.is_signal === 0).length})
          </button>
          <button
            className={`btn ${filter === 'pending' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setFilter('pending')}
          >
            Pending ({tasks.filter(t => t.status === 'pending').length})
          </button>
          <button
            className={`btn ${filter === 'completed' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setFilter('completed')}
          >
            Completed ({tasks.filter(t => t.status === 'completed').length})
          </button>
        </div>
      </div>

      {error && <div className="error">{error}</div>}

      {filteredTasks.length === 0 ? (
        <div className="card">
          <p style={{ textAlign: 'center', color: '#718096' }}>
            No tasks found. {filter !== 'all' ? 'Try changing the filter.' : 'Click "Add Task" to create one!'}
          </p>
        </div>
      ) : (
        <div className="card">
          <ul className="task-list">
            {filteredTasks.map(task => (
              <li
                key={task.id}
                className={`task-item ${task.is_signal === 1 ? 'signal' : 'noise'} ${task.status === 'completed' ? 'completed' : ''}`}
              >
                <div className="task-header">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flex: 1 }}>
                    <input
                      type="checkbox"
                      checked={task.status === 'completed'}
                      onChange={() => handleToggleComplete(task)}
                      style={{ width: '20px', height: '20px', cursor: 'pointer' }}
                    />
                    <div style={{ flex: 1 }}>
                      <div className="task-title">{task.title}</div>
                      <div style={{ fontSize: '0.875rem', color: '#718096', marginTop: '0.25rem' }}>
                        {getProjectName(task.project_id)}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    {task.is_signal === 1 && <span className="badge badge-signal">SIGNAL</span>}
                    <span className={`badge badge-${task.status}`}>{task.status}</span>
                  </div>
                </div>

                {task.description && (
                  <p style={{ marginTop: '0.5rem', color: '#4a5568' }}>{task.description}</p>
                )}

                <div className="task-meta">
                  {task.deadline && <span>📅 {format(new Date(task.deadline), 'MMM d, yyyy')}</span>}
                  {task.impact_score > 0 && <span>💪 Impact: {task.impact_score}/10</span>}
                  {task.revenue_potential > 0 && <span>💰 ${task.revenue_potential}</span>}
                  {task.time_estimate && <span>⏱️ {task.time_estimate}h</span>}
                </div>

                <div className="task-actions" style={{ marginTop: '0.75rem' }}>
                  <button className="btn btn-secondary" onClick={() => openEditModal(task)}>
                    Edit
                  </button>
                  <button className="btn btn-danger" onClick={() => handleDeleteTask(task.id)}>
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={() => { setShowModal(false); setEditingTask(null); }}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingTask ? 'Edit Task' : 'Add New Task'}</h2>
              <button className="modal-close" onClick={() => { setShowModal(false); setEditingTask(null); }}>×</button>
            </div>

            <form onSubmit={editingTask ? handleUpdateTask : handleCreateTask}>
              <div className="input-group">
                <label>Project (Optional)</label>
                <select
                  value={newTask.project_id}
                  onChange={(e) => setNewTask({ ...newTask, project_id: e.target.value })}
                >
                  <option value="">No Project</option>
                  {projects.map(project => (
                    <option key={project.id} value={project.id}>{project.name}</option>
                  ))}
                </select>
              </div>

              <div className="input-group">
                <label>Task Title *</label>
                <input
                  type="text"
                  value={newTask.title}
                  onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                  required
                  placeholder="e.g., Review Q4 financial reports"
                />
              </div>

              <div className="input-group">
                <label>Description</label>
                <textarea
                  value={newTask.description}
                  onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                  placeholder="Add details about this task..."
                />
              </div>

              <div className="grid-2">
                <div className="input-group">
                  <label>Deadline</label>
                  <input
                    type="date"
                    value={newTask.deadline}
                    onChange={(e) => setNewTask({ ...newTask, deadline: e.target.value })}
                  />
                </div>

                <div className="input-group">
                  <label>Time Estimate (hours)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={newTask.time_estimate}
                    onChange={(e) => setNewTask({ ...newTask, time_estimate: parseFloat(e.target.value) })}
                  />
                </div>
              </div>

              <div className="grid-2">
                <div className="input-group">
                  <label>Impact Score (0-10)</label>
                  <input
                    type="number"
                    min="0"
                    max="10"
                    value={newTask.impact_score}
                    onChange={(e) => setNewTask({ ...newTask, impact_score: parseInt(e.target.value) })}
                  />
                </div>

                <div className="input-group">
                  <label>Revenue Potential ($)</label>
                  <input
                    type="number"
                    min="0"
                    value={newTask.revenue_potential}
                    onChange={(e) => setNewTask({ ...newTask, revenue_potential: parseFloat(e.target.value) })}
                  />
                </div>
              </div>

              <div className="input-group">
                <label>Dependencies</label>
                <input
                  type="text"
                  value={newTask.dependencies}
                  onChange={(e) => setNewTask({ ...newTask, dependencies: e.target.value })}
                  placeholder="e.g., Waiting on client approval"
                />
              </div>

              <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
                <button type="submit" className="btn btn-primary">
                  {editingTask ? 'Update Task' : 'Create Task'}
                </button>
                <button type="button" className="btn btn-secondary" onClick={() => { setShowModal(false); setEditingTask(null); }}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Tasks;
