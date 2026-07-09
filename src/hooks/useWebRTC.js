import { useState, useRef, useCallback, useEffect } from 'react';

const STUN_SERVERS = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] };

export const useWebRTC = (socket) => {
  const [callState, setCallState] = useState('idle');
  const [remoteUser, setRemoteUser] = useState(null);
  const [incomingCall, setIncomingCall] = useState(null);
  const [callError, setCallError] = useState('');

  const pcRef = useRef(null);
  const localStreamRef = useRef(null);
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);

  const cleanup = useCallback(() => {
    localStreamRef.current?.getTracks().forEach((track) => track.stop());
    pcRef.current?.close();
    pcRef.current = null;
    localStreamRef.current = null;
    setCallState('idle');
    setRemoteUser(null);
    setIncomingCall(null);
    setCallError('');
  }, []);

  const createPeerConnection = useCallback(
    (targetUserId) => {
      const pc = new RTCPeerConnection(STUN_SERVERS);

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          socket?.emit('ice_candidate', {
            targetUserId,
            candidate: event.candidate,
          });
        }
      };

      pc.ontrack = (event) => {
        if (remoteVideoRef.current) {
          remoteVideoRef.current.srcObject = event.streams[0];
        }
      };

      pcRef.current = pc;
      return pc;
    },
    [socket]
  );

  const startCall = useCallback(
    async (receiver) => {
      if (!socket || callState !== 'idle') return;

      try {
        setCallError('');
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        localStreamRef.current = stream;
        if (localVideoRef.current) localVideoRef.current.srcObject = stream;

        const pc = createPeerConnection(receiver.id);
        stream.getTracks().forEach((track) => pc.addTrack(track, stream));

        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);

        setRemoteUser(receiver);
        setCallState('calling');
        socket.emit('call_user', { receiverId: receiver.id, offer });
      } catch (err) {
        setCallError(err.message || 'Could not access camera/microphone');
        cleanup();
      }
    },
    [socket, callState, createPeerConnection, cleanup]
  );

  const acceptCall = useCallback(async () => {
    if (!socket || !incomingCall) return;

    try {
      setCallError('');
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      localStreamRef.current = stream;
      if (localVideoRef.current) localVideoRef.current.srcObject = stream;

      const pc = createPeerConnection(incomingCall.callerId);
      stream.getTracks().forEach((track) => pc.addTrack(track, stream));

      await pc.setRemoteDescription(new RTCSessionDescription(incomingCall.offer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      socket.emit('call_accepted', {
        callerId: incomingCall.callerId,
        answer,
      });

      setRemoteUser({ id: incomingCall.callerId, name: incomingCall.callerName });
      setIncomingCall(null);
      setCallState('connected');
    } catch (err) {
      setCallError(err.message || 'Could not access camera/microphone');
      cleanup();
    }
  }, [socket, incomingCall, createPeerConnection, cleanup]);

  const rejectCall = useCallback(() => {
    if (incomingCall) {
      socket?.emit('call_rejected', { callerId: incomingCall.callerId });
    }
    cleanup();
  }, [socket, incomingCall, cleanup]);

  const endCall = useCallback(() => {
    const targetId = remoteUser?.id || incomingCall?.callerId;
    if (targetId) {
      socket?.emit('call_ended', { targetUserId: targetId });
    }
    cleanup();
  }, [socket, remoteUser, incomingCall, cleanup]);

  useEffect(() => {
    if (!socket) return;

    const onIncomingCall = ({ callerId, callerName, offer }) => {
      setIncomingCall({ callerId, callerName, offer });
      setCallState('incoming');
    };

    const onCallAnswer = async ({ answer, receiverId, receiverName }) => {
      const pc = pcRef.current;
      if (!pc) return;

      await pc.setRemoteDescription(new RTCSessionDescription(answer));
      setRemoteUser({ id: receiverId, name: receiverName });
      setCallState('connected');
    };

    const onCallRejected = () => {
      setCallError('Call was declined');
      cleanup();
    };

    const onIceCandidate = async ({ candidate }) => {
      const pc = pcRef.current;
      if (pc && candidate) {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      }
    };

    const onCallEnded = () => cleanup();

    socket.on('incoming_call', onIncomingCall);
    socket.on('call_answer', onCallAnswer);
    socket.on('call_rejected', onCallRejected);
    socket.on('ice_candidate', onIceCandidate);
    socket.on('call_ended', onCallEnded);

    return () => {
      socket.off('incoming_call', onIncomingCall);
      socket.off('call_answer', onCallAnswer);
      socket.off('call_rejected', onCallRejected);
      socket.off('ice_candidate', onIceCandidate);
      socket.off('call_ended', onCallEnded);
    };
  }, [socket, cleanup]);

  return {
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
  };
};
