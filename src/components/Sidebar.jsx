import { useSocket } from '../context/SocketContext';

const Sidebar = ({ users, conversations, selectedUserId, onSelectUser, loading }) => {
  const { isUserOnline } = useSocket();

  const getLastMessage = (userId) => {
    const conv = conversations.find((c) => c.user.id === userId);
    return conv?.lastMessage;
  };

  const sortedUsers = [...users].sort((a, b) => {
    const aMsg = getLastMessage(a.id);
    const bMsg = getLastMessage(b.id);
    if (aMsg && bMsg) return new Date(bMsg.createdAt) - new Date(aMsg.createdAt);
    if (aMsg) return -1;
    if (bMsg) return 1;
    return a.name.localeCompare(b.name);
  });

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <h2>Messages</h2>
      </div>

      <div className="sidebar-users">
        {loading && <p className="text-muted sidebar-loading">Loading users...</p>}
        {!loading && users.length === 0 && (
          <p className="text-muted sidebar-loading">No other users yet.</p>
        )}
        {!loading &&
          sortedUsers.map((u) => {
            const lastMsg = getLastMessage(u.id);
            const online = isUserOnline(u.id);

            return (
              <button
                key={u.id}
                className={`sidebar-user ${selectedUserId === u.id ? 'active' : ''}`}
                onClick={() => onSelectUser(u)}
              >
                <div className="sidebar-user-avatar">
                  <div className="avatar avatar-sm">{u.name.charAt(0).toUpperCase()}</div>
                  <span className={`status-dot ${online ? 'online' : 'offline'}`} />
                </div>
                <div className="sidebar-user-info">
                  <div className="sidebar-user-top">
                    <span className="sidebar-user-name">{u.name}</span>
                    {lastMsg && (
                      <span className="sidebar-user-time">
                        {new Date(lastMsg.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    )}
                  </div>
                  {lastMsg ? (
                    <span className="sidebar-user-preview">
                      {lastMsg.senderId === u.id ? '' : 'You: '}
                      {lastMsg.message}
                    </span>
                  ) : (
                    <span className="sidebar-user-preview text-muted">
                      {online ? 'Online' : 'Offline'}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
      </div>
    </aside>
  );
};

export default Sidebar;
