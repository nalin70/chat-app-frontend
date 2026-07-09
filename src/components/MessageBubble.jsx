const formatFileSize = (bytes) => {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const FileContent = ({ message }) => {
  const { messageType, fileUrl, fileName, fileSize, mimeType } = message;

  if (messageType === 'IMAGE') {
    return (
      <a href={fileUrl} target="_blank" rel="noopener noreferrer" className="file-preview-link">
        <img src={fileUrl} alt={fileName} className="file-image-preview" loading="lazy" />
      </a>
    );
  }

  if (messageType === 'VIDEO') {
    return (
      <video controls className="file-video-player" preload="metadata">
        <source src={fileUrl} type={mimeType || 'video/mp4'} />
        Your browser does not support video playback.
      </video>
    );
  }

  if (messageType === 'DOCUMENT' && mimeType === 'application/pdf') {
    return (
      <a href={fileUrl} target="_blank" rel="noopener noreferrer" className="file-doc-link">
        <span className="file-doc-icon">📄</span>
        <span className="file-doc-name">{fileName}</span>
        <span className="file-doc-action">Open PDF</span>
      </a>
    );
  }

  return (
    <a href={fileUrl} download={fileName} target="_blank" rel="noopener noreferrer" className="file-doc-link">
      <span className="file-doc-icon">📎</span>
      <span className="file-doc-name">{fileName}</span>
      <span className="file-doc-action">Download</span>
    </a>
  );
};

const MessageBubble = ({ message, isOwn }) => {
  const time = new Date(message.createdAt).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  const isFileMessage = message.messageType && message.messageType !== 'TEXT';

  return (
    <div className={`message-bubble ${isOwn ? 'own' : 'other'} ${isFileMessage ? 'file-message' : ''}`}>
      <div className="message-content">
        {isFileMessage ? (
          <>
            <FileContent message={message} />
            {message.fileName && (
              <div className="file-meta">
                <span className="file-meta-name">{message.fileName}</span>
                {message.fileSize && (
                  <span className="file-meta-size">{formatFileSize(message.fileSize)}</span>
                )}
              </div>
            )}
          </>
        ) : (
          message.message
        )}
      </div>
      <span className="message-time">{time}</span>
    </div>
  );
};

export default MessageBubble;
