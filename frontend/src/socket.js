import { io } from 'socket.io-client';

const socketUrl = process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000';
export const connectSocket = () => io(socketUrl, { auth: { token: localStorage.getItem('token') } });
