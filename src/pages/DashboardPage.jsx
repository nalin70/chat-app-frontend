import { useEffect, useState, useCallback, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useWebRTC } from '../hooks/useWebRTC';
import { userAPI, messageAPI } from '../api/axios';
import Sidebar from '../components/Sidebar';
import ChatWindow from '../components/ChatWindow';
import VideoCall from '../components/VideoCall';
import IncomingCallModal from '../components/IncomingCallModal';
import LoadingSpinner from '../components/LoadingSpinner';

const DashboardPage = () => {
  const { user } = useAuth();
  const { socket, isUserOnline } = useSocket();
  const {
    callState,
    remoteUser,
    incomingCall,
    callError,
    localVideoRef,
    remoteVideoRef,
    startCall,
    acceptCall,
    rejectCall,
    endCall,
  } = useWebRTC(socket);

  const [users, setUsers] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [error, setError] = useState('');
  const [messageError, setMessageError] = useState('');
  const [typingUser, setTypingUser] = useState(null);
  const typingTimeout = useRef(null);

  useEffect(() => {
    setError('');
    Promise.all([userAPI.getUsers(), messageAPI.getConversations()])
      .then(([usersRes, convRes]) => {
        setUsers(usersRes.data.data.users);
        setConversations(convRes.data.data.conversations);
      })
      .catch(() => setError('Failed to load users. Please refresh the page.'))
      .finally(() => setLoadingUsers(false));
  }, []);

  const loadMessages = useCallback(async (userId) => {
    setLoadingMessages(true);
    setMessageError('');
    try {
      const { data } = await messageAPI.getMessages(userId);
      setMessages(data.data.messages);
    } catch {
      setMessageError('Failed to load messages.');
      setMessages([]);
    } finally {
      setLoadingMessages(false);
    }
  }, []);

  const handleSelectUser = (selected) => {
    setSelectedUser(selected);
    setTypingUser(null);
    loadMessages(selected.id);
  };

  const updateConversation = useCallback(
    (message) => {
      const partnerId = message.senderId === user.id ? message.receiverId : message.senderId;
      const partner = users.find((u) => u.id === partnerId);
      if (!partner) return;

      const lastMessage = {
        id: message.id,
        message: message.message,
        senderId: message.senderId,
        createdAt: message.createdAt,
      };

      setConversations((prev) => {
        const idx = prev.findIndex((c) => c.user.id === partnerId);
        if (idx >= 0) {
          const updated = [...prev];
          updated[idx] = { ...updated[idx], lastMessage };
          return updated;
        }
        return [{ user: partner, lastMessage }, ...prev];
      });
    },
    [user.id, users]
  );

  useEffect(() => {
    if (!socket) return;

    const handleReceiveMessage = ({ message }) => {
      const isActiveChat =
        selectedUser &&
        (message.senderId === selectedUser.id || message.receiverId === selectedUser.id);

      if (isActiveChat) {
        setMessages((prev) => {
          if (prev.some((m) => m.id === message.id)) return prev;
          return [...prev, message];
        });
        setTypingUser(null);
      }

      updateConversation(message);
    };

    const handleTyping = ({ senderId, senderName }) => {
      if (selectedUser?.id === senderId) {
        setTypingUser(senderName);
        clearTimeout(typingTimeout.current);
        typingTimeout.current = setTimeout(() => setTypingUser(null), 3000);
      }
    };

    const handleStopTyping = ({ senderId }) => {
      if (selectedUser?.id === senderId) {
        setTypingUser(null);
        clearTimeout(typingTimeout.current);
      }
    };

    const handleSocketError = ({ message }) => {
      setMessageError(message);
    };

    socket.on('receive_message', handleReceiveMessage);
    socket.on('typing', handleTyping);
    socket.on('stop_typing', handleStopTyping);
    socket.on('error', handleSocketError);

    return () => {
      socket.off('receive_message', handleReceiveMessage);
      socket.off('typing', handleTyping);
      socket.off('stop_typing', handleStopTyping);
      socket.off('error', handleSocketError);
      clearTimeout(typingTimeout.current);
    };
  }, [socket, selectedUser, updateConversation]);

  if (loadingUsers) {
    return (
      <div className="chat-layout loading-layout">
        <LoadingSpinner label="Loading chat..." />
      </div>
    );
  }

  return (
    <>
      <div className="chat-layout">
        {error && <div className="alert alert-error layout-error">{error}</div>}
        <Sidebar
          users={users}
          conversations={conversations}
          selectedUserId={selectedUser?.id}
          onSelectUser={handleSelectUser}
          loading={false}
        />
        <ChatWindow
          selectedUser={selectedUser}
          messages={messages}
          loading={loadingMessages}
          typingUser={typingUser}
          error={messageError}
          onStartCall={startCall}
          isUserOnline={isUserOnline}
          inCall={callState !== 'idle'}
          onUploadError={setMessageError}
        />
      </div>

      {callState === 'incoming' && incomingCall && (
        <IncomingCallModal
          callerName={incomingCall.callerName}
          onAccept={acceptCall}
          onReject={rejectCall}
        />
      )}

      <VideoCall
        callState={callState}
        remoteUser={remoteUser}
        localVideoRef={localVideoRef}
        remoteVideoRef={remoteVideoRef}
        onEndCall={endCall}
        callError={callError}
      />
    </>
  );
};

export default DashboardPage;
