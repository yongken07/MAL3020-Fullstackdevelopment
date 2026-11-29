import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import api, { errorMessage } from './api';
import { connectSocket } from './socket';

const preview = (message) => (message?.text || '').slice(0, 80);

function ChatRoom({ user, allowSend = false }) {
  const { roomId } = useParams();
  const [room, setRoom] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [editing, setEditing] = useState(null);
  const [replyTo, setReplyTo] = useState(null);
  const [typing, setTyping] = useState({});
  const [muteUntil, setMuteUntil] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const typingTimer = useRef();
  const socketRef = useRef();

  const load = useCallback(async () => {
    setLoading(true); setError(''); setRoom(null);
    try {
      const [roomResponse, messageResponse] = await Promise.all([api.get(`/rooms/${roomId}`), api.get(`/rooms/${roomId}/messages`)]);
      setRoom(roomResponse.data); setMessages(messageResponse.data); setMuteUntil(roomResponse.data.myMuteUntil || null);
    } catch (err) { setError(errorMessage(err)); } finally { setLoading(false); }
  }, [roomId]);
  useEffect(() => { load(); setReplyTo(null); }, [load, roomId]);

  useEffect(() => {
    const socket = connectSocket();
    socketRef.current = socket;
    socket.emit('room:join', roomId);
    socket.on('message:new', (message) => {
      if (String(message.room) === String(roomId)) setMessages((current) => current.some((item) => item._id === message._id) ? current : [...current, message]);
    });
    socket.on('message:deleted', ({ roomId: deletedRoomId, messageId }) => {
      if (String(deletedRoomId) === String(roomId)) setMessages((current) => current.filter((message) => message._id !== messageId).map((message) => String(message.replyTo?._id || message.replyTo) === String(messageId) ? { ...message, replyTo: null } : message));
    });
    socket.on('message:updated', (message) => {
      if (String(message.room) === String(roomId)) setMessages((current) => current.map((item) => item._id === message._id ? message : String(item.replyTo?._id || item.replyTo) === String(message._id) ? { ...item, replyTo: { ...item.replyTo, text: message.text, sender: message.sender } } : item));
    });
    socket.on('typing:start', ({ roomId: typingRoomId, userId, name }) => {
      if (String(typingRoomId) === String(roomId) && String(userId) !== String(user.id)) setTyping((current) => ({ ...current, [userId]: name }));
    });
    socket.on('typing:stop', ({ roomId: typingRoomId, userId }) => {
      if (String(typingRoomId) === String(roomId)) setTyping((current) => { const next = { ...current }; delete next[userId]; return next; });
    });
    const muted = ({ roomId: mutedRoomId, userId, until }) => {
      if (String(mutedRoomId) === String(roomId) && String(userId) === String(user.id)) setMuteUntil(until);
    };
    socket.on('room:muted', muted);
    socket.on('user:muted', ({ roomId: mutedRoomId, until }) => { if (String(mutedRoomId) === String(roomId)) setMuteUntil(until); });
    return () => { socket.emit('room:leave', roomId); socket.disconnect(); };
  }, [roomId, user.id]);

  useEffect(() => {
    if (!muteUntil) return undefined;
    const delay = new Date(muteUntil).getTime() - Date.now();
    if (delay <= 0) { setMuteUntil(null); return undefined; }
    const timer = setTimeout(() => setMuteUntil(null), delay + 50);
    return () => clearTimeout(timer);
  }, [muteUntil]);

  const stopTyping = () => { clearTimeout(typingTimer.current); socketRef.current?.emit('typing:stop', roomId); };
  const onTextChange = (event) => {
    setText(event.target.value);
    socketRef.current?.emit('typing:start', roomId);
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(stopTyping, 1200);
  };
  const send = async (event) => {
    event.preventDefault();
    if (!text.trim() || muteUntil) return;
    try {
      await api.post(`/rooms/${roomId}/messages`, { text, replyTo: replyTo?._id });
      setText(''); setReplyTo(null); stopTyping();
    } catch (err) { setError(errorMessage(err)); if (err.response?.data?.until) setMuteUntil(err.response.data.until); }
  };
  const deleteMessage = async (messageId) => {
    try { await api.delete(`/messages/${messageId}`); } catch (err) { setError(errorMessage(err)); }
  };
  const saveEdit = async (messageId) => {
    if (!editing?.text.trim()) return;
    try { await api.put(`/messages/${messageId}`, { text: editing.text }); setEditing(null); }
    catch (err) { setError(errorMessage(err)); }
  };
  const muteUser = async (targetId) => {
    const value = window.prompt('Mute for how many minutes?', '10');
    if (value === null) return;
    try { await api.post(`/rooms/${roomId}/mute`, { userId: targetId, minutes: Number(value) }); } catch (err) { setError(errorMessage(err)); }
  };
  const scrollToOriginal = (messageId) => document.getElementById(`message-${messageId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  if (loading) return <main className="chat"><p className="muted">Loading room...</p></main>;
  if (error && !room) return <main className="chat"><p className="error">{error}</p><button className="link" onClick={load}>Try again</button></main>;
  const isRoomModerator = user.role === 'admin' || room.moderators?.some((moderator) => String(moderator._id) === String(user.id));
  const muted = muteUntil && new Date(muteUntil) > new Date();
  return <main className="chat"><header className="chat-header"><div><h2># {room.name}</h2><p className="muted">{room.description || 'No description'}</p></div><button className="link" onClick={load}>Refresh</button></header>
    <section className="messages">{messages.length ? messages.map((message) => {
      const own = String(message.sender?._id) === String(user.id);
      const canDelete = own || isRoomModerator;
      const canMute = isRoomModerator && !own && message.sender?.role === 'student';
      const isEditing = editing?.id === message._id;
      const quoted = message.replyTo && typeof message.replyTo === 'object' ? message.replyTo : null;
      return <article className="message" id={`message-${message._id}`} key={message._id}><strong>{message.sender?.name || 'Unknown'}</strong>{quoted ? <button className="reply-quote" onClick={() => scrollToOriginal(quoted._id)}><strong>{quoted.sender?.name || 'Unknown'}</strong><span>{preview(quoted)}</span></button> : message.replyPreview ? <div className="reply-quote deleted"><strong>Message deleted</strong></div> : null}{isEditing ? <div className="edit-message"><input value={editing.text} onChange={(event) => setEditing({ ...editing, text: event.target.value })} /><button className="link" onClick={() => saveEdit(message._id)}>Save</button><button className="link" onClick={() => setEditing(null)}>Cancel</button></div> : <span>{message.text}{message.edited && <em> (edited)</em>}</span>}<div className="message-actions">{allowSend && !isEditing && <button className="link icon-action" title="Reply" aria-label="Reply" onClick={() => setReplyTo(message)}>↩</button>}{own && !isEditing && <button className="link icon-action" title="Edit" aria-label="Edit" onClick={() => setEditing({ id: message._id, text: message.text })}>✎</button>}{canDelete && <button className="link icon-action" title="Delete" aria-label="Delete" onClick={() => deleteMessage(message._id)}>🗑</button>}{canMute && <button className="link" onClick={() => muteUser(message.sender._id)}>Mute</button>}</div></article>;
    }) : <p className="muted">No messages yet.</p>}</section>
    {Object.values(typing).map((name) => <p className="typing" key={name}>{name} is typing...</p>)}
    {error && <p className="error">{error}</p>}{allowSend && (muted ? <p className="muted">You are muted until {new Date(muteUntil).toLocaleTimeString()}.</p> : <>{replyTo && <div className="reply-bar"><div><strong>Replying to {replyTo.sender?.name || 'Unknown'}:</strong><span>{preview(replyTo)}</span></div><button className="link" aria-label="Cancel reply" onClick={() => setReplyTo(null)}>X</button></div>}<form className="send-box" onSubmit={send}><input value={text} onChange={onTextChange} placeholder={`Message #${room.name}`} /><button className="primary">Send</button></form></>)}</main>;
}
export default ChatRoom;
