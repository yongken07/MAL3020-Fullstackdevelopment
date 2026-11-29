import React, { useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import Auth from './Auth';
import StudentArea from './StudentArea';
import AdminArea from './AdminArea';
import './App.css';

const homeFor = (user) => user?.role === 'admin' ? '/admin' : '/student';

function App() {
  const [user, setUser] = useState(() => {
    if (!localStorage.getItem('token')) return null;
    try { return JSON.parse(localStorage.getItem('user')); } catch { return null; }
  });
  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };
  const updateUser = (nextUser) => {
    localStorage.setItem('user', JSON.stringify(nextUser));
    setUser(nextUser);
  };
  const studentUser = user && user.role !== 'admin';
  const adminUser = user?.role === 'admin';

  return <BrowserRouter><Routes>
    <Route path="/student/login" element={user ? <Navigate to={homeFor(user)} replace /> : <Auth area="student" onLoginSuccess={setUser} />} />
    <Route path="/admin/login" element={user ? <Navigate to={homeFor(user)} replace /> : <Auth area="admin" onLoginSuccess={setUser} />} />
    <Route path="/student/*" element={studentUser ? <StudentArea user={user} onLogout={logout} onUserUpdate={updateUser} /> : <Navigate to={user ? '/admin' : '/student/login'} replace />} />
    <Route path="/admin/*" element={adminUser ? <AdminArea user={user} onLogout={logout} /> : <Navigate to={user ? '/student' : '/admin/login'} replace />} />
    <Route path="*" element={<Navigate to={user ? homeFor(user) : '/student/login'} replace />} />
  </Routes></BrowserRouter>;
}

export default App;


