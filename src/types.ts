export interface User {
  id: string;
  username: string;
  email: string;
  password: string;
  createdAt: string;
  updatedAt: string;
}

export interface Post {
  id: string;
  title: string;
  content: string;
  authorId: string;
  createdAt: string;
  updatedAt: string;
}

export interface LikeRecord {
  id: string;
  userId: string;
  postId: string;
  createdAt: string;
}

export interface ViewRecord {
  id: string;
  postId: string;
  viewerId?: string;
  createdAt: string;
}

export interface AppData {
  users: User[];
  posts: Post[];
  likes: LikeRecord[];
  views: ViewRecord[];
}

export interface PostSummary extends Post {
  author: { id: string; username: string; email: string };
  likesCount: number;
  viewsCount: number;
  likedByMe: boolean;
  score: number;
}
