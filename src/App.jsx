import {Navigate, Route, Routes} from 'react-router';
import Layout from './components/Layout';
import NewTask from './pages/NewTask';
import NewWorkflow from './pages/NewWorkflow';
import ProjectPage from './pages/ProjectPage';
import ProjectsPage from './pages/ProjectsPage';
import TaskDetails from './pages/TaskDetails';
import TasksPage from './pages/TasksPage';
import WhoAreYou from './pages/WhoAreYou';

// URL → screen (the screens map from the wireframe).
const App = () => (
  <Routes>
    <Route path="/" element={<WhoAreYou />} />
    <Route element={<Layout />}>
      <Route path="/tasks" element={<TasksPage />} />
      <Route path="/tasks/new" element={<NewTask />} />
      <Route path="/tasks/:id" element={<TaskDetails />} />
      <Route path="/projects" element={<ProjectsPage />} />
      <Route path="/projects/:id" element={<ProjectPage />} />
      <Route path="/workflows/new" element={<NewWorkflow />} />
    </Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
);

export default App;
