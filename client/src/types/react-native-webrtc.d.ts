// Stub type declarations for react-native-webrtc.
// Replace with: npx expo install react-native-webrtc (requires expo-dev-client + native build)
declare module 'react-native-webrtc' {
  export class RTCPeerConnection {
    connectionState: string;
    constructor(config?: any);
    addEventListener(event: string, handler: (e: any) => void): void;
    addTrack(track: any, stream: any): void;
    createOffer(options?: any): Promise<any>;
    createAnswer(options?: any): Promise<any>;
    setLocalDescription(desc: any): Promise<void>;
    setRemoteDescription(desc: any): Promise<void>;
    addIceCandidate(candidate: any): Promise<void>;
    close(): void;
  }

  export class RTCSessionDescription {
    constructor(init: RTCSessionDescriptionInit);
  }

  export class RTCIceCandidate {
    constructor(init: RTCIceCandidateInit);
  }

  export const mediaDevices: {
    getUserMedia(constraints: { audio: boolean; video: boolean }): Promise<MediaStream>;
  };

  export class MediaStream {
    getTracks(): any[];
  }
}
