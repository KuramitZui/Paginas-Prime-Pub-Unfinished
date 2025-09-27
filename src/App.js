
import './App.css';
import { BrowserRouter, Routes, Route } from 'react-router-dom';  // Direct import, no alias
import Welcome from './pages/Welcome';
import Profile from './pages/Profile';
import Login from './pages/Login';
import Settings from './pages/Settings';
import Books from './pages/Books';
import Admins from './pages/Admins';
function App() {
  return (
    <>
      <BrowserRouter> 
        <Routes>
          <Route path="/" element={<Welcome />} />
          <Route path="/login" element={<Login />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/books" element={<Books />} />
          <Route path="/admins" element={<Admins />} />
          {/* Add more routes as needed */}
        </Routes>
      </BrowserRouter>
    </>
  );
}

export default App;
