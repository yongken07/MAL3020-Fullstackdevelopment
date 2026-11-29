import React, { useCallback, useEffect, useState } from 'react';
import { NavLink, Route, Routes } from 'react-router-dom';
import api, { errorMessage } from './api';
import ChatRoom from './ChatRoom';

function Profile({ user, onUserUpdate, onLogout }) {
  const [name, setName] = useState(user.name);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const save = async (event) => {
    event.preventDefault();
    try {
      setError(''); setNotice('');
      const updated = (await api.put('/users/me', { name })).data;
      onUserUpdate({ ...user, ...updated, id: updated.id || user.id });
      setNotice('Profile updated.');
    } catch (err) { setError(errorMessage(err)); }
  };
  const deactivate = async () => {
    if (!window.confirm('Deactivate your account? You will be logged out and cannot sign in again.')) return;
    try { await api.delete('/users/me'); onLogout(); }
    catch (err) { setError(errorMessage(err)); }
  };
  return <main className="chat profile-page"><h2>My Profile</h2>{error && <p className="error">{error}</p>}{notice && <p className="notice">{notice}</p>}
    <dl className="profile-details"><dt>Student ID</dt><dd>{user.studentId}</dd><dt>Role</dt><dd>{user.role}</dd></dl>
    <form className="room-form" onSubmit={save}><label>Name<input value={name} onChange={(event) => setName(event.target.value)} required /></label><button className="primary">Save name</button></form>
    <section className="danger-zone"><h3>Deactivate account</h3><p>This disables your account and logs you out.</p><button className="danger" onClick={deactivate}>Deactivate my account</button></section>
  </main>;
}

function StudentHome({ user, rooms }) {
  return <main className="chat room-browser"><header className="chat-header"><div><h2>Browse rooms</h2><p className="muted">Choose a room and see its current activity.</p></div></header>
    {rooms.length ? <section className="room-cards">{rooms.map((room) => <article className="room-card" key={room._id}><h3><NavLink to={`/student/rooms/${room._id}`}># {room.name}</NavLink></h3><p>{room.description || 'No description yet.'}</p><dl className="room-stats"><div><dt>Active now</dt><dd>{room.activeUsers}</dd></div><div><dt>Messages today</dt><dd>{room.todayMessageCount}</dd></div><div><dt>Total messages</dt><dd>{room.messageCount}</dd></div></dl><NavLink className="link" to={`/student/rooms/${room._id}`}>Open room</NavLink></article>)}</section> : <p className="muted">No rooms yet.</p>}
  </main>;
}
function StudentArea({ user, onLogout, onUserUpdate }) {
  const [rooms, setRooms] = useState([]);
  const [error, setError] = useState('');
  const loadRooms = useCallback(async () => {
    try { setError(''); setRooms((await api.get('/rooms')).data); }
    catch (err) { setError(errorMessage(err)); }
  }, []);
  useEffect(() => {
    loadRooms();
    const refresh = setInterval(loadRooms, 10000);
    return () => clearInterval(refresh);
  }, [loadRooms]);

  return <div className="dashboard">
    <aside className="sidebar">
      <div className="profile"><strong>{user.name}</strong><span className={`badge badge-${user.role}`}>{user.role}</span><small>Student ID: {user.studentId}</small><button className="link" onClick={onLogout}>Logout</button></div>
      <h3>Student menu</h3><nav><NavLink end className="menu-link" to="/student">Browse rooms</NavLink><NavLink className="menu-link" to="/student/profile">My Profile</NavLink></nav>
      <h3>Interest Rooms</h3>{error && <p className="error">{error}</p>}
      <ul className="room-list">{rooms.length ? rooms.map((room) => <li key={room._id}><NavLink to={`/student/rooms/${room._id}`}># {room.name}</NavLink></li>) : <li className="muted">No rooms yet.</li>}</ul>
    </aside>
    <Routes>
      <Route path="rooms/:roomId" element={<ChatRoom user={user} allowSend />} />
      <Route path="profile" element={<Profile user={user} onUserUpdate={onUserUpdate} onLogout={onLogout} />} />
      <Route path="*" element={<StudentHome user={user} rooms={rooms} />} />
    </Routes>
  </div>;
}
export default StudentArea;
