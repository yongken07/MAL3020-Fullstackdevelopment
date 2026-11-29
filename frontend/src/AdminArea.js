import React, { useCallback, useEffect, useState } from 'react';
import { NavLink, Route, Routes } from 'react-router-dom';
import api, { errorMessage } from './api';
import ChatRoom from './ChatRoom';

function RoomEdit({ room, onSave, onCancel }) {
  const [name, setName] = useState(room.name);
  const [description, setDescription] = useState(room.description || '');
  return <form className="room-form inline-form" onSubmit={(event) => { event.preventDefault(); onSave(room._id, name, description); }}>
    <input aria-label="Room name" value={name} onChange={(event) => setName(event.target.value)} required />
    <input aria-label="Room description" value={description} onChange={(event) => setDescription(event.target.value)} />
    <div className="button-row"><button className="primary">Save</button><button type="button" className="link" onClick={onCancel}>Cancel</button></div>
  </form>;
}

function AdminHome({ rooms, name, description, error, setName, setDescription, createRoom, deleteRoom, updateRoom }) {
  const [editing, setEditing] = useState(null);
  return <main className="admin-content"><h1>Admin area</h1><p>Manage CampusChat interest rooms.</p>{error && <p className="error">{error}</p>}
    <section className="admin-card"><h2>Create room</h2><form className="room-form" onSubmit={createRoom}><input placeholder="Room name" value={name} onChange={(event) => setName(event.target.value)} required /><input placeholder="Description (optional)" value={description} onChange={(event) => setDescription(event.target.value)} /><button className="primary">Create room</button></form></section>
    <section className="admin-card"><h2>Rooms</h2>{rooms.length ? <ul className="admin-rooms">{rooms.map((room) => <li key={room._id}>{editing === room._id ? <RoomEdit room={room} onSave={async (...values) => { await updateRoom(...values); setEditing(null); }} onCancel={() => setEditing(null)} /> : <><span><NavLink to={`/admin/rooms/${room._id}`}># {room.name}</NavLink><small>{room.description || 'No description'}</small></span><div className="button-row"><button className="link" onClick={() => setEditing(room._id)}>Edit</button><button className="danger" onClick={() => deleteRoom(room._id)}>Delete</button></div></>}</li>)}</ul> : <p className="muted">No rooms yet.</p>}</section>
  </main>;
}

function Moderators({ rooms, refreshRooms }) {
  const [users, setUsers] = useState([]);
  const [selected, setSelected] = useState({});
  const [error, setError] = useState('');
  const loadUsers = useCallback(async () => { try { setUsers((await api.get('/users')).data.filter((user) => user.isActive && user.role !== 'admin')); } catch (err) { setError(errorMessage(err)); } }, []);
  useEffect(() => { loadUsers(); }, [loadUsers]);
  const assign = async (roomId) => { const userId = selected[roomId]; if (!userId) return; try { setError(''); await api.post(`/rooms/${roomId}/moderators`, { userId }); setSelected((current) => ({ ...current, [roomId]: '' })); await Promise.all([refreshRooms(), loadUsers()]); } catch (err) { setError(errorMessage(err)); } };
  const remove = async (roomId, userId) => { try { setError(''); await api.delete(`/rooms/${roomId}/moderators/${userId}`); await Promise.all([refreshRooms(), loadUsers()]); } catch (err) { setError(errorMessage(err)); } };
  return <main className="admin-content"><h1>Moderators</h1><p>Assign students to moderate individual rooms.</p>{error && <p className="error">{error}</p>}<section className="admin-card">{rooms.length ? rooms.map((room) => <section className="moderator-room" key={room._id}><h2># {room.name}</h2><p>{room.moderators?.length ? room.moderators.map((moderator) => <span className="moderator" key={moderator._id}>{moderator.name} ({moderator.studentId}) <button className="link" onClick={() => remove(room._id, moderator._id)}>Remove</button></span>) : <span className="muted">No moderators assigned.</span>}</p><div className="assign-row"><select value={selected[room._id] || ''} onChange={(event) => setSelected((current) => ({ ...current, [room._id]: event.target.value }))}><option value="">Select a student</option>{users.map((student) => <option key={student._id} value={student._id}>{student.name} ({student.studentId})</option>)}</select><button className="primary" onClick={() => assign(room._id)}>Add moderator</button></div></section>) : <p className="muted">No rooms yet.</p>}</section></main>;
}

function Logs() {
  const [logs, setLogs] = useState([]);
  const [error, setError] = useState('');
  useEffect(() => { api.get('/logs').then((response) => setLogs(response.data)).catch((err) => setError(errorMessage(err))); }, []);
  return <main className="admin-content"><h1>Moderation Logs</h1>{error && <p className="error">{error}</p>}<section className="admin-card table-wrap">{logs.length ? <table><thead><tr><th>Time</th><th>Action</th><th>Who did it</th><th>Target user</th><th>Room</th><th>Details</th></tr></thead><tbody>{logs.map((log) => <tr key={log._id}><td>{new Date(log.createdAt).toLocaleString()}</td><td>{log.action}</td><td>{log.performedBy?.name || 'Unknown'}</td><td>{log.targetUser?.name || '-'}</td><td>{log.room?.name || '-'}</td><td>{log.details || '-'}</td></tr>)}</tbody></table> : <p className="muted">No moderation logs yet.</p>}</section></main>;
}

function ReportList({ title, items, label }) {
  return <section className="report-section"><h2>{title}</h2>{items.length ? <ul className="report-list">{items.map((item) => <li key={item.id || item.date}><span>{item[label]}</span><strong>{item.count}</strong></li>)}</ul> : <p className="muted">No moderation actions recorded.</p>}</section>;
}

function ModerationReport({ report, error, refresh }) {
  return <main className="admin-content"><div className="report-heading"><div><h1>Moderation report</h1><p>Live moderation activity summary.</p></div><button className="primary" onClick={refresh}>Refresh report</button></div>{error && <p className="error">{error}</p>}
    {report && <><section className="admin-card"><h2>Total logged actions</h2><p className="report-total">{report.totalLogs}</p></section><section className="admin-card report-grid"><ReportList title="Actions per moderator" items={report.actionsPerModerator} label="label" /><ReportList title="Actions per room" items={report.actionsPerRoom} label="label" /><ReportList title="Actions per day" items={report.actionsPerDay} label="date" /></section></>}
  </main>;
}

function AdminArea({ user, onLogout }) {
  const [rooms, setRooms] = useState([]);
  const [report, setReport] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const loadAdminData = useCallback(async () => {
    try {
      setError('');
      const [roomsResponse, reportResponse] = await Promise.all([api.get('/rooms'), api.get('/admin/reports/moderation')]);
      setRooms(roomsResponse.data);
      setReport(reportResponse.data);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);
  useEffect(() => { loadAdminData(); }, [loadAdminData]);
  const createRoom = async (event) => { event.preventDefault(); try { await api.post('/rooms', { name, description }); setName(''); setDescription(''); await loadAdminData(); } catch (err) { setError(errorMessage(err)); } };
  const updateRoom = async (id, nextName, nextDescription) => { try { await api.put(`/rooms/${id}`, { name: nextName, description: nextDescription }); await loadAdminData(); } catch (err) { setError(errorMessage(err)); throw err; } };
  const deleteRoom = async (id) => { try { await api.delete(`/rooms/${id}`); await loadAdminData(); } catch (err) { setError(errorMessage(err)); } };
  const home = <AdminHome rooms={rooms} name={name} description={description} error={error} setName={setName} setDescription={setDescription} createRoom={createRoom} deleteRoom={deleteRoom} updateRoom={updateRoom} />;
  return <div className="admin-page"><header className="admin-header"><div><strong>{user.name}</strong> <span className="badge badge-admin">admin</span></div><nav className="admin-nav"><NavLink to="/admin">Rooms</NavLink><NavLink to="/admin/moderators">Moderators</NavLink><NavLink to="/admin/logs">Moderation Logs</NavLink><NavLink to="/admin/reports">Reports</NavLink></nav><button className="link" onClick={onLogout}>Logout</button></header><Routes><Route path="rooms/:roomId" element={<ChatRoom user={user} />} /><Route path="moderators" element={<Moderators rooms={rooms} refreshRooms={loadAdminData} />} /><Route path="logs" element={<Logs />} /><Route path="reports" element={<ModerationReport report={report} error={error} refresh={loadAdminData} />} /><Route path="*" element={home} /></Routes></div>;
}
export default AdminArea;
