import { useEffect, useRef } from 'react';
import MessageBubble from './MessageBubble';
import MessageInput from './MessageInput';
import LoadingSpinner from './LoadingSpinner';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';

const ChatWindow = ({
  selectedUser,
  messages,
  loading,
  typingUser,
  error,
  onStartCall,
  isUserOnline,
  inCall,
  onUploadError,
}) => {
  const { user } = useAuth();
  const { connected } = useSocket();
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typingUser]);

  if (!selectedUser) {
    return (
      <div className="chat-window empty">
        <div className="empty-chat">
          <div className="empty-chat-icon">💬</div>
          <h3>Select a conversation</h3>
          <p>Choose a user from the sidebar to start chatting</p>
        </div>
      </div>
    );
  }

  return (
    <div className="chat-window">
      <div className="chat-header">
        <div className="chat-header-user">
          <div className="avatar avatar-sm">{selectedUser.name.charAt(0).toUpperCase()}</div>
          <div>
            <span className="chat-header-name">{selectedUser.name}</span>
            <span
              className={`chat-status ${isUserOnline(selectedUser.id) ? 'online' : 'offline'}`}
            >
              {isUserOnline(selectedUser.id) ? 'Online' : 'Offline'}
              {!connected && ' · Reconnecting...'}
            </span>
          </div>
        </div>
        <button
          className="btn btn-outline btn-call"
          onClick={() => onStartCall(selectedUser)}
          disabled={!connected || inCall || !isUserOnline(selectedUser.id)}
          title={!isUserOnline(selectedUser.id) ? 'User is offline' : 'Start video call'}
        >
          📹 Call
        </button>
      </div>

      {error && <div className="alert alert-error chat-error">{error}</div>}

      <div className="chat-messages">
        {loading && <LoadingSpinner size="sm" label="Loading messages..." />}
        {!loading && messages.length === 0 && (
          <p className="text-muted chat-loading">No messages yet. Say hello!</p>
        )}
        {messages.map((msg) => (
          <MessageBubble key={msg.id} message={msg} isOwn={msg.senderId === user.id} />
        ))}
        {typingUser && (
          <div className="typing-indicator">
            <span className="typing-dots">
              <span />
              <span />
              <span />
            </span>
            {typingUser} is typing...
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <MessageInput
        receiverId={selectedUser.id}
        disabled={!connected}
        onUploadError={onUploadError}
      />
    </div>
  );
};

export default ChatWindow;
