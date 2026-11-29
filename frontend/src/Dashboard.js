import React, { useCallback, useEffect, useState } from 'react';
import { Route, Routes } from 'react-router-dom';
import api, { errorMessage } from './api';
import Sidebar from './Sidebar';
import ChatRoom from './ChatRoom';

function Dashboard({ user, onLogout }) {
  const [rooms, setRooms] = useState([]);
  const [error, setError] = useState('');

  const loadRooms = useCallback(async () => {
    try {
      setError('');
      const response = await api.get('/rooms');
      setRooms(response.data);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);

  useEffect(() => { loadRooms(); }, [loadRooms]);

  return (
    <div className="dashboard">
      <Sidebar user={user} rooms={rooms} error={error} onLogout={onLogout} />
      <Routes>
        <Route path="rooms/:roomId" element={<ChatRoom />} />
        <Route path="*" element={<main className="chat empty"><h2>Welcome, {user.name}!</h2><p>Pick an interest room from the sidebar.</p></main>} />
      </Routes>
    </div>
  );
}

export default Dashboard;
