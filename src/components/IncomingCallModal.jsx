const IncomingCallModal = ({ callerName, onAccept, onReject }) => {
  return (
    <div className="call-overlay">
      <div className="incoming-call-modal">
        <div className="incoming-call-avatar">
          {callerName?.charAt(0).toUpperCase()}
        </div>
        <h3>Incoming Call</h3>
        <p>{callerName} is calling you...</p>
        <div className="call-actions">
          <button className="btn btn-danger" onClick={onReject}>
            Decline
          </button>
          <button className="btn btn-success" onClick={onAccept}>
            Accept
          </button>
        </div>
      </div>
    </div>
  );
};

export default IncomingCallModal;
