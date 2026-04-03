export interface UserRow {
  id: string;
  username: string;
  password_hash: string;
  public_key: string;
  created_at: number;
}

export interface ConversationRow {
  id: string;
  created_at: number;
}

export interface ConversationParticipantRow {
  conversation_id: string;
  user_id: string;
  joined_at: number;
}

export interface MessageRow {
  id: string;
  conversation_id: string;
  sender_id: string;
  ciphertext: string;
  message_type: 'text' | 'file';
  file_id: string | null;
  sent_at: number;
  expires_at: number | null;
  is_group: number; // 0 | 1
}

export interface MessageFileRow {
  id: string;
  uploader_id: string;
  original_name: string;
  mime_type: string;
  file_size: number;
  storage_path: string;
  uploaded_at: number;
  expires_at: number | null;
}

export interface GroupRow {
  id: string;
  name: string;
  created_by: string;
  created_at: number;
}

export interface GroupMemberRow {
  group_id: string;
  user_id: string;
  role: 'admin' | 'member';
  joined_at: number;
}

export interface GroupKeyBundleRow {
  group_id: string;
  recipient_user_id: string;
  encrypted_group_key: string;
  key_version: number;
  created_at: number;
}
