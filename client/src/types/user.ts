export interface User {
  userId: string;
  username: string;
  publicKey: string;
}

export interface AuthState {
  userId: string;
  username: string;
  token: string;
}
