import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import {
  createPost,
  deletePost,
  getDashboard,
  getLeaderboard,
  getPostById,
  getUserProfile,
  listPosts,
  loginUser,
  registerUser,
  toggleLike,
  updatePost,
} from "./handlers.js";
import { verifyToken } from "./auth.js";

interface AuthenticatedRequest extends Request {
  user?: { userId: string; username: string; email: string };
}

const app = express();
app.use(express.json());
app.use(cors({ origin: true, credentials: true }));

const optionalAuthMiddleware = (req: AuthenticatedRequest, _res: Response, next: NextFunction) => {
  const header = req.headers.authorization;
  if (header?.startsWith("Bearer ")) {
    const token = header.slice(7);
    const payload = verifyToken(token);
    if (payload) {
      req.user = payload;
    }
  }
  next();
};

app.use(optionalAuthMiddleware);

const authMiddleware = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  if (!req.user) {
    res.status(401).json({ message: "Authentication required." });
    return;
  }
  next();
};

app.get("/", (_req, res) => {
  res.json({ status: "ok", message: "Backend API is running." });
});

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.post("/auth/register", async (req, res) => {
  try {
    const result = await registerUser(req.body);
    res.status(201).json(result);
  } catch (error) {
    res.status(400).json({ message: error instanceof Error ? error.message : "Registration failed." });
  }
});

app.post("/auth/login", async (req, res) => {
  try {
    const result = await loginUser(req.body);
    res.json(result);
  } catch (error) {
    res.status(401).json({ message: error instanceof Error ? error.message : "Login failed." });
  }
});

app.get("/posts", async (req: AuthenticatedRequest, res) => {
  try {
    const sort = String(req.query.sort ?? "latest");
    const result = await listPosts(sort, req.user?.userId);
    res.json(result);
  } catch (error) {
    res.status(500).json({ message: error instanceof Error ? error.message : "Unable to load posts." });
  }
});

app.get("/posts/:id", async (req: AuthenticatedRequest, res) => {
  try {
    const postId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const result = await getPostById(postId, req.user?.userId);
    res.json(result);
  } catch (error) {
    res.status(404).json({ message: error instanceof Error ? error.message : "Unable to load post." });
  }
});

app.post("/posts", authMiddleware, async (req: AuthenticatedRequest, res) => {
  try {
    const result = await createPost(req.body, req.user!.userId);
    res.status(201).json(result);
  } catch (error) {
    res.status(400).json({ message: error instanceof Error ? error.message : "Unable to create post." });
  }
});

app.put("/posts/:id", authMiddleware, async (req: AuthenticatedRequest, res) => {
  try {
    const postId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const result = await updatePost(postId, req.body, req.user!.userId);
    res.json(result);
  } catch (error) {
    res.status(403).json({ message: error instanceof Error ? error.message : "Unable to update post." });
  }
});

app.delete("/posts/:id", authMiddleware, async (req: AuthenticatedRequest, res) => {
  try {
    const postId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const result = await deletePost(postId, req.user!.userId);
    res.json(result);
  } catch (error) {
    res.status(403).json({ message: error instanceof Error ? error.message : "Unable to delete post." });
  }
});

app.post("/posts/:id/like", authMiddleware, async (req: AuthenticatedRequest, res) => {
  try {
    const postId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const result = await toggleLike(postId, req.user!.userId);
    res.json(result);
  } catch (error) {
    res.status(400).json({ message: error instanceof Error ? error.message : "Unable to update like." });
  }
});

app.delete("/posts/:id/like", authMiddleware, async (req: AuthenticatedRequest, res) => {
  try {
    const postId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const result = await toggleLike(postId, req.user!.userId);
    res.json(result);
  } catch (error) {
    res.status(400).json({ message: error instanceof Error ? error.message : "Unable to update like." });
  }
});

app.get("/leaderboard", async (_req, res) => {
  try {
    const result = await getLeaderboard();
    res.json(result);
  } catch (error) {
    res.status(500).json({ message: error instanceof Error ? error.message : "Unable to load leaderboard." });
  }
});

app.get("/users/:id", async (req: AuthenticatedRequest, res) => {
  try {
    const userId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const result = await getUserProfile(userId);
    res.json(result);
  } catch (error) {
    res.status(404).json({ message: error instanceof Error ? error.message : "Unable to load profile." });
  }
});

app.get("/dashboard", authMiddleware, async (req: AuthenticatedRequest, res) => {
  try {
    const result = await getDashboard(req.user!.userId);
    res.json(result);
  } catch (error) {
    res.status(500).json({ message: error instanceof Error ? error.message : "Unable to load dashboard." });
  }
});

app.listen(process.env.PORT || 3001, () => {
  console.log(`Server listening on port ${process.env.PORT || 3001}`);
});