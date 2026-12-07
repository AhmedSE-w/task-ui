import {useState} from 'react';
import {useNavigate} from 'react-router';
import {api} from '../api';
import {Empty, ErrorBox, Field, Loading} from '../components/ui';
import {formatDate} from '../format';
import {useLoad} from '../useLoad';

const ProjectsPage = () => {
  const navigate = useNavigate();
  const {data: projects, error, loading, reload} = useLoad(() => api.listProjects());
  const [showForm, setShowForm] = useState(false);

  return (
    <>
      <div className="page-head">
        <h1>Projects</h1>
        <button className="primary" onClick={() => setShowForm(!showForm)}>
          {showForm ? 'Close' : '+ New project'}
        </button>
      </div>

      {showForm && (
        <NewProjectForm
          onCreated={() => {
            setShowForm(false);
            reload();
          }}
        />
      )}

      <ErrorBox message={error} />
      {loading ? (
        <Loading />
      ) : projects?.length === 0 ? (
        <Empty>No projects yet. Create the first one.</Empty>
      ) : (
        projects && (
          <div className="card flush">
            <table className="table clickable stack-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Status</th>
                  <th>Owner</th>
                  <th>Due</th>
                </tr>
              </thead>
              <tbody>
                {projects.map((project) => (
                  <tr key={project.id} onClick={() => navigate(`/projects/${project.id}`)}>
                    <td>
                      <div className="title-cell">{project.name}</div>
                      {project.description && <div className="sub">{project.description}</div>}
                    </td>
                    <td>
                      <span className={`badge project-${project.status}`}>{project.status}</span>
                    </td>
                    <td data-label="Owner:">{project.owner_id}</td>
                    <td
                      data-label="Due:"
                      className={project.due_date ? undefined : 'hide-on-phone'}
                    >
                      {formatDate(project.due_date)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}
    </>
  );
};

const NewProjectForm = ({onCreated}) => {
  const [form, setForm] = useState({name: '', description: '', start_date: '', due_date: ''});
  const [error, setError] = useState(null);
  const set = (key) => (event) => setForm({...form, [key]: event.target.value});

  const submit = async (event) => {
    event.preventDefault();
    setError(null);
    const body = {name: form.name.trim()};
    for (const key of ['description', 'start_date', 'due_date']) {
      if (form[key].trim()) body[key] = form[key].trim();
    }
    try {
      await api.createProject(body);
      onCreated();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <form className="card form-card stack" onSubmit={submit}>
      <ErrorBox message={error} />
      <Field label="Name *">
        <input
          value={form.name}
          onChange={set('name')}
          placeholder="Riyadh pharmacies verification"
          required
        />
      </Field>
      <Field label="Description">
        <input value={form.description} onChange={set('description')} />
      </Field>
      <div className="row">
        <Field label="Start date">
          <input type="date" value={form.start_date} onChange={set('start_date')} />
        </Field>
        <Field label="Due date">
          <input
            type="date"
            value={form.due_date}
            min={form.start_date || undefined}
            onChange={set('due_date')}
          />
        </Field>
      </div>
      <div className="row-end">
        <button className="primary" type="submit" disabled={!form.name.trim()}>
          Create project
        </button>
      </div>
    </form>
  );
};

export default ProjectsPage;
