import { useState, useRef, useEffect } from 'react';
import { useSocket } from '../context/SocketContext';
import { fileAPI } from '../api/axios';

const TYPING_DELAY = 1000;
const ALLOWED_EXTENSIONS = [
  'jpg', 'jpeg', 'png', 'webp', 'gif',
  'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt',
  'zip', 'mp4',
];

const MessageInput = ({ receiverId, disabled, onUploadError }) => {
  const [text, setText] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const { sendMessage, sendTyping, sendStopTyping } = useSocket();
  const typingTimeout = useRef(null);
  const isTyping = useRef(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    return () => {
      if (typingTimeout.current) clearTimeout(typingTimeout.current);
      if (isTyping.current && receiverId) {
        sendStopTyping(receiverId);
      }
    };
  }, [receiverId, sendStopTyping]);

  const handleTyping = () => {
    if (!receiverId) return;

    if (!isTyping.current) {
      isTyping.current = true;
      sendTyping(receiverId);
    }

    clearTimeout(typingTimeout.current);
    typingTimeout.current = setTimeout(() => {
      isTyping.current = false;
      sendStopTyping(receiverId);
    }, TYPING_DELAY);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || !receiverId || disabled || uploading) return;

    sendMessage(receiverId, trimmed);
    setText('');

    if (isTyping.current) {
      isTyping.current = false;
      sendStopTyping(receiverId);
      clearTimeout(typingTimeout.current);
    }
  };

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !receiverId || disabled) return;

    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!ext || !ALLOWED_EXTENSIONS.includes(ext)) {
      onUploadError?.('File type not allowed');
      e.target.value = '';
      return;
    }

    if (file.size > 20 * 1024 * 1024) {
      onUploadError?.('File size exceeds 20 MB limit');
      e.target.value = '';
      return;
    }

    setUploading(true);
    setUploadProgress(0);
    onUploadError?.('');

    try {
      await fileAPI.upload(receiverId, file, setUploadProgress);
    } catch (err) {
      onUploadError?.(
        err.response?.data?.message || 'Failed to upload file. Please try again.'
      );
    } finally {
      setUploading(false);
      setUploadProgress(0);
      e.target.value = '';
    }
  };

  return (
    <div className="message-input-wrapper">
      {uploading && (
        <div className="upload-progress">
          <div className="upload-progress-bar" style={{ width: `${uploadProgress}%` }} />
          <span className="upload-progress-text">Uploading... {uploadProgress}%</span>
        </div>
      )}
      <form className="message-input-form" onSubmit={handleSubmit}>
        <input
          ref={fileInputRef}
          type="file"
          className="file-input-hidden"
          onChange={handleFileSelect}
          accept={ALLOWED_EXTENSIONS.map((e) => `.${e}`).join(',')}
          disabled={disabled || uploading}
        />
        <button
          type="button"
          className="btn btn-attach"
          onClick={() => fileInputRef.current?.click()}
          disabled={disabled || uploading}
          title="Attach file"
        >
          📎
        </button>
        <input
          type="text"
          className="message-input"
          placeholder={uploading ? 'Uploading file...' : 'Type a message...'}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            handleTyping();
          }}
          disabled={disabled || uploading}
        />
        <button
          type="submit"
          className="btn btn-primary send-btn"
          disabled={!text.trim() || disabled || uploading}
        >
          Send
        </button>
      </form>
    </div>
  );
};

export default MessageInput;
