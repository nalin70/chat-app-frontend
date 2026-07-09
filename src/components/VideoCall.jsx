const VideoCall = ({
  callState,
  remoteUser,
  localVideoRef,
  remoteVideoRef,
  onEndCall,
  callError,
}) => {
  if (callState !== 'calling' && callState !== 'connected') return null;

  return (
    <div className="call-overlay">
      <div className="video-call-container">
        <div className="video-call-header">
          <h3>
            {callState === 'calling' ? `Calling ${remoteUser?.name}...` : remoteUser?.name}
          </h3>
          {callError && <p className="call-error">{callError}</p>}
        </div>

        <div className="video-grid">
          <video ref={remoteVideoRef} autoPlay playsInline className="video-remote" />
          <video ref={localVideoRef} autoPlay playsInline muted className="video-local" />
        </div>

        <div className="call-actions">
          <button className="btn btn-danger btn-call-end" onClick={onEndCall}>
            End Call
          </button>
        </div>
      </div>
    </div>
  );
};

export default VideoCall;
