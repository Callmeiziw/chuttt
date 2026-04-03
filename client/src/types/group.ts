export interface Group {
  id: string;
  name: string;
  createdBy: string;
  createdAt: number;
}

export interface GroupMember {
  userId: string;
  username: string;
  publicKey: string;
  role: 'admin' | 'member';
}

export interface GroupDetail extends Group {
  members: GroupMember[];
}
