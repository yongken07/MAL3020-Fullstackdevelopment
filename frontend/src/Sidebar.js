import React from 'react';
import { NavLink } from 'react-router-dom';

function Sidebar({ user, rooms, error, onLogout }) {
  return (
    <aside className="sidebar">
      <div className="profile">
        <strong>{user.name}</strong>
        <span className={`badge badge-${user.role}`}>{user.role}</span>
        <small>Student ID: {user.studentId}</small>
        <button className="link" onClick={onLogout}>Logout</button>
      </div>
      <h3>Interest Rooms</h3>
      {error && <p className="error">{error}</p>}
      <nav aria-label="Interest rooms">
        <ul className="room-list">
          {rooms.length === 0 ? <li className="muted">No rooms yet.</li> : rooms.map((room) => (
            <li key={room._id}><NavLink to={`/rooms/${room._id}`}># {room.name}</NavLink></li>
          ))}
        </ul>
      </nav>
    </aside>
  );
}

export default Sidebar;
