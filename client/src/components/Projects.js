import React, { useState, useEffect } from 'react';
import { getProjects, createProject, deleteProject, getTasks } from '../api';

function Projects() {
  const [projects, setProjects] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [newProject, setNewProject] = useState({
    name: '',
    description: '',
    priority: 5,
    auto_generate_tasks: true
  });
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');
  const [projectTasks, setProjectTasks] = useState({});

  useEffect(() => {
    loadProjects();
  }, []);

  const loadProjects = async () => {
    try {
      setLoading(true);
      const res = await getProjects();
      setProjects(res.data);

      // Load tasks for each project
      const tasksPromises = res.data.map(p => getTasks({ project_id: p.id }));
      const tasksResults = await Promise.all(tasksPromises);
      const tasksMap = {};
      res.data.forEach((p, i) => {
        tasksMap[p.id] = tasksResults[i].data;
      });
      setProjectTasks(tasksMap);

      setLoading(false);
    } catch (error) {
      console.error('Error loading projects:', error);
      setError('Failed to load projects');
      setLoading(false);
    }
  };

  const handleCreateProject = async (e) => {
    e.preventDefault();
    try {
      setCreating(true);
      setError('');
      await createProject(newProject);
      setShowModal(false);
      setNewProject({
        name: '',
        description: '',
        priority: 5,
        auto_generate_tasks: true
      });
      await loadProjects();
      setCreating(false);
    } catch (error) {
      console.error('Error creating project:', error);
      setError('Failed to create project');
      setCreating(false);
    }
  };

  const handleDeleteProject = async (id) => {
    if (window.confirm('Are you sure you want to delete this project and all its tasks?')) {
      try {
        await deleteProject(id);
        await loadProjects();
      } catch (error) {
        console.error('Error deleting project:', error);
        setError('Failed to delete project');
      }
    }
  };

  if (loading) {
    return <div className="loading">Loading projects...</div>;
  }

  return (
    <div className="projects">
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2>Your Projects (3-5 Most Pressing)</h2>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>
            + Add Project
          </button>
        </div>
        <p style={{ marginTop: '0.5rem', color: '#718096' }}>
          Focus on your 3-5 most important projects. The AI will break them down into actionable tasks.
        </p>
      </div>

      {error && <div className="error">{error}</div>}

      {projects.length === 0 ? (
        <div className="card">
          <p style={{ textAlign: 'center', color: '#718096' }}>
            No projects yet. Click "Add Project" to get started!
          </p>
        </div>
      ) : (
        <div>
          {projects.map(project => (
            <div key={project.id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div style={{ flex: 1 }}>
                  <h3>{project.name}</h3>
                  <p style={{ color: '#718096', marginBottom: '1rem' }}>{project.description}</p>
                  <div style={{ color: '#718096', fontSize: '0.875rem' }}>
                    <span>Priority: {project.priority}/10</span>
                    <span style={{ marginLeft: '1rem' }}>
                      Tasks: {projectTasks[project.id]?.length || 0}
                    </span>
                  </div>
                </div>
                <button
                  className="btn btn-danger"
                  onClick={() => handleDeleteProject(project.id)}
                >
                  Delete
                </button>
              </div>

              {projectTasks[project.id]&& projectTasks[project.id].length > 0 && (
                <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid #e2e8f0' }}>
                  <h4 style={{ marginBottom: '0.75rem', color: '#4a5568' }}>Tasks:</h4>
                  <ul style={{ listStyle: 'none', padding: 0 }}>
                    {projectTasks[project.id].slice(0, 5).map(task => (
                      <li key={task.id} style={{ padding: '0.5rem', background: '#f7fafc', marginBottom: '0.5rem', borderRadius: '6px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span>{task.title}</span>
                          <div>
                            {task.is_signal === 1 && <span className="badge badge-signal">SIGNAL</span>}
                            <span className={`badge badge-${task.status}`} style={{ marginLeft: '0.5rem' }}>
                              {task.status}
                            </span>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                  {projectTasks[project.id].length > 5 && (
                    <p style={{ color: '#718096', fontSize: '0.875rem', marginTop: '0.5rem' }}>
                      ...and {projectTasks[project.id].length - 5} more tasks
                    </p>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Add New Project</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>

            <form onSubmit={handleCreateProject}>
              <div className="input-group">
                <label>Project Name *</label>
                <input
                  type="text"
                  value={newProject.name}
                  onChange={(e) => setNewProject({ ...newProject, name: e.target.value })}
                  required
                  placeholder="e.g., Launch new product line"
                />
              </div>

              <div className="input-group">
                <label>Description</label>
                <textarea
                  value={newProject.description}
                  onChange={(e) => setNewProject({ ...newProject, description: e.target.value })}
                  placeholder="Describe the project goals and outcomes..."
                />
              </div>

              <div className="input-group">
                <label>Priority (0-10)</label>
                <input
                  type="number"
                  min="0"
                  max="10"
                  value={newProject.priority}
                  onChange={(e) => setNewProject({ ...newProject, priority: parseInt(e.target.value) })}
                />
              </div>

              <div className="input-group">
                <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={newProject.auto_generate_tasks}
                    onChange={(e) => setNewProject({ ...newProject, auto_generate_tasks: e.target.checked })}
                    style={{ width: 'auto', marginRight: '0.5rem' }}
                  />
                  Auto-generate tasks using AI
                </label>
              </div>

              <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
                <button type="submit" className="btn btn-primary" disabled={creating}>
                  {creating ? 'Creating...' : 'Create Project'}
                </button>
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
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

export default Projects;
