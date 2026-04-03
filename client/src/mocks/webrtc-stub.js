// Stub for react-native-webrtc — used in Expo Go (no native build).
// Calls will silently no-op. Install react-native-webrtc + expo-dev-client for real WebRTC.

class RTCPeerConnection {
  connectionState = 'new';
  addEventListener() {}
  addTrack() {}
  async createOffer() { return {}; }
  async createAnswer() { return {}; }
  async setLocalDescription() {}
  async setRemoteDescription() {}
  async addIceCandidate() {}
  close() {}
}

class RTCSessionDescription {
  constructor(init) { Object.assign(this, init); }
}

class RTCIceCandidate {
  constructor(init) { Object.assign(this, init); }
}

class MediaStream {
  getTracks() { return []; }
}

const mediaDevices = {
  async getUserMedia() { return new MediaStream(); },
};

module.exports = {
  RTCPeerConnection,
  RTCSessionDescription,
  RTCIceCandidate,
  MediaStream,
  mediaDevices,
};
