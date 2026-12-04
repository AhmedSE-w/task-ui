import {Navigate, Route, Routes} from 'react-router';
import Layout from './components/Layout';
import RequireRole from './components/RequireRole';
import NewTask from './pages/NewTask';
import NewWorkflow from './pages/NewWorkflow';
import ProjectPage from './pages/ProjectPage';
import ProjectsPage from './pages/ProjectsPage';
import TaskDetails from './pages/TaskDetails';
import TasksPage from './pages/TasksPage';
import WhoAreYou from './pages/WhoAreYou';

const MANAGERS = ['manager', 'admin'];

// URL → screen (the screens map from the wireframe).
// A project page stays open to workers too: Task details links to the project of a task.
const App = () => (
  <Routes>
    <Route path="/" element={<WhoAreYou />} />
    <Route element={<Layout />}>
      <Route path="/tasks" element={<TasksPage />} />
      <Route
        path="/tasks/new"
        element={
          <RequireRole roles={MANAGERS}>
            <NewTask />
          </RequireRole>
        }
      />
      <Route path="/tasks/:id" element={<TaskDetails />} />
      <Route
        path="/projects"
        element={
          <RequireRole roles={MANAGERS}>
            <ProjectsPage />
          </RequireRole>
        }
      />
      <Route path="/projects/:id" element={<ProjectPage />} />
      <Route
        path="/workflows/new"
        element={
          <RequireRole roles={['admin']}>
            <NewWorkflow />
          </RequireRole>
        }
      />
    </Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
);

export default App;
