import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { errorMessage } from './api';

function Auth({ area, onLoginSuccess }) {
  const [isRegister, setIsRegister] = useState(false);
  const [studentId, setStudentId] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const navigate = useNavigate();
  const isAdminLogin = area === 'admin';

  const handleSubmit = async (event) => {
    event.preventDefault();
    setMessage('');
    try {
      const response = await api.post(isRegister ? '/auth/register' : '/auth/login', isRegister
        ? { studentId, password, name }
        : { studentId, password });
      const user = response.data.user;
      if (isAdminLogin && user.role !== 'admin') {
        setMessage('This account is not an admin account.');
        return;
      }
      if (!isAdminLogin && user.role === 'admin') {
        setMessage('Please use the admin login page.');
        return;
      }
      localStorage.setItem('token', response.data.token);
      localStorage.setItem('user', JSON.stringify(user));
      onLoginSuccess(user);
      navigate(user.role === 'admin' ? '/admin' : '/student', { replace: true });
    } catch (err) {
      setMessage(errorMessage(err));
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-card">
        <h1>CampusChat</h1>
        <h2>{isRegister ? 'Student registration' : `${isAdminLogin ? 'Admin' : 'Student'} login`}</h2>
        {message && <p className="error" role="alert">{message}</p>}
        <form onSubmit={handleSubmit}>
          {isRegister && <label>Full Name<input value={name} onChange={(event) => setName(event.target.value)} required /></label>}
          <label>{isAdminLogin ? 'Admin username' : 'Student ID'}<input value={studentId} onChange={(event) => setStudentId(event.target.value)} required /></label>
          <label>Password<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
          <button className="primary" type="submit">{isRegister ? 'Register' : 'Login'}</button>
        </form>
        {!isAdminLogin && <button className="link" onClick={() => { setIsRegister(!isRegister); setMessage(''); }}>
          {isRegister ? 'Already have an account? Login' : 'Need an account? Register'}
        </button>}
      </section>
    </main>
  );
}

export default Auth;

