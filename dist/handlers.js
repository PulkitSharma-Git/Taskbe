import { createToken, hashPassword, verifyPassword } from "./auth.js";
import { prisma } from "./prisma.js";
const isEmailValid = (email) => /.+@.+\..+/.test(email);
const postInclude = {
    author: {
        select: {
            id: true,
            username: true,
            email: true,
        },
    },
    likes: true,
    views: true,
};
const buildPostSummary = (post, currentUserId) => {
    const createdAt = new Date(post.createdAt).getTime();
    const hoursSinceCreation = Math.max(1, (Date.now() - createdAt) / 3_600_000);
    const score = (post.likes.length * 2 + post.views.length) / (hoursSinceCreation + 2);
    return {
        id: post.id,
        title: post.title,
        content: post.content,
        authorId: post.authorId,
        createdAt: post.createdAt.toISOString(),
        updatedAt: post.updatedAt.toISOString(),
        author: post.author ?? { id: post.authorId, username: "Unknown", email: "" },
        likesCount: post.likes.length,
        viewsCount: post.views.length,
        likedByMe: Boolean(currentUserId && post.likes.some((like) => like.userId === currentUserId)),
        score,
    };
};
export const registerUser = async (input) => {
    if (!input.username?.trim() || !input.email?.trim() || !input.password?.trim()) {
        throw new Error("Username, email, and password are required.");
    }
    if (!isEmailValid(input.email)) {
        throw new Error("Please provide a valid email.");
    }
    if (input.password.length < 6) {
        throw new Error("Password must be at least 6 characters long.");
    }
    const emailLower = input.email.toLowerCase();
    const existingUser = await prisma.user.findUnique({
        where: { email: emailLower },
    });
    if (existingUser) {
        throw new Error("A user with that email already exists.");
    }
    const user = await prisma.user.create({
        data: {
            username: input.username.trim(),
            email: emailLower,
            password: hashPassword(input.password),
        },
    });
    return {
        user: { id: user.id, username: user.username, email: user.email },
        token: createToken({ userId: user.id, username: user.username, email: user.email }),
    };
};
export const loginUser = async (input) => {
    if (!input.email?.trim() || !input.password?.trim()) {
        throw new Error("Email and password are required.");
    }
    const emailLower = input.email.toLowerCase();
    const user = await prisma.user.findUnique({
        where: { email: emailLower },
    });
    if (!user || !verifyPassword(input.password, user.password)) {
        throw new Error("Invalid email or password.");
    }
    return {
        user: { id: user.id, username: user.username, email: user.email },
        token: createToken({ userId: user.id, username: user.username, email: user.email }),
    };
};
export const listPosts = async (sort = "latest", currentUserId) => {
    const posts = await prisma.post.findMany({
        include: postInclude,
    });
    const summaries = posts
        .map((post) => buildPostSummary(post, currentUserId))
        .sort((left, right) => {
        switch (sort) {
            case "oldest":
                return new Date(left.createdAt).getTime() - new Date(right.createdAt).getTime();
            case "liked":
                return right.likesCount - left.likesCount;
            case "viewed":
                return right.viewsCount - left.viewsCount;
            case "trending":
                return right.score - left.score;
            default:
                return new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime();
        }
    });
    return summaries;
};
export const getPostById = async (postId, currentUserId) => {
    const post = await prisma.post.findUnique({
        where: { id: postId },
        include: postInclude,
    });
    if (!post) {
        throw new Error("Post not found.");
    }
    if (!currentUserId || currentUserId !== post.authorId) {
        await prisma.view.create({
            data: {
                postId: post.id,
                viewerId: currentUserId || null,
            },
        });
        // Re-fetch post to include new view count
        const updatedPost = await prisma.post.findUnique({
            where: { id: postId },
            include: postInclude,
        });
        return buildPostSummary(updatedPost, currentUserId);
    }
    return buildPostSummary(post, currentUserId);
};
export const createPost = async (input, currentUserId) => {
    if (!input.title?.trim() || !input.content?.trim()) {
        throw new Error("Title and content are required.");
    }
    const post = await prisma.post.create({
        data: {
            title: input.title.trim(),
            content: input.content.trim(),
            authorId: currentUserId,
        },
        include: postInclude,
    });
    return buildPostSummary(post, currentUserId);
};
export const updatePost = async (postId, input, currentUserId) => {
    const post = await prisma.post.findUnique({
        where: { id: postId },
    });
    if (!post) {
        throw new Error("Post not found.");
    }
    if (post.authorId !== currentUserId) {
        throw new Error("You are not authorized to edit this post.");
    }
    if (!input.title?.trim() || !input.content?.trim()) {
        throw new Error("Title and content are required.");
    }
    const updatedPost = await prisma.post.update({
        where: { id: postId },
        data: {
            title: input.title.trim(),
            content: input.content.trim(),
        },
        include: postInclude,
    });
    return buildPostSummary(updatedPost, currentUserId);
};
export const deletePost = async (postId, currentUserId) => {
    const post = await prisma.post.findUnique({
        where: { id: postId },
    });
    if (!post) {
        throw new Error("Post not found.");
    }
    if (post.authorId !== currentUserId) {
        throw new Error("You are not authorized to delete this post.");
    }
    await prisma.$transaction([
        prisma.like.deleteMany({ where: { postId } }),
        prisma.view.deleteMany({ where: { postId } }),
        prisma.post.delete({ where: { id: postId } }),
    ]);
    return { deleted: true };
};
export const toggleLike = async (postId, currentUserId) => {
    const post = await prisma.post.findUnique({
        where: { id: postId },
    });
    if (!post) {
        throw new Error("Post not found.");
    }
    if (post.authorId === currentUserId) {
        throw new Error("You cannot like your own post.");
    }
    const existingLike = await prisma.like.findUnique({
        where: {
            userId_postId: {
                userId: currentUserId,
                postId,
            },
        },
    });
    if (existingLike) {
        await prisma.like.delete({
            where: {
                id: existingLike.id,
            },
        });
        return { liked: false };
    }
    await prisma.like.create({
        data: {
            userId: currentUserId,
            postId,
        },
    });
    return { liked: true };
};
export const getLeaderboard = async () => {
    const posts = await prisma.post.findMany({
        include: postInclude,
    });
    return posts
        .map((post) => buildPostSummary(post))
        .sort((left, right) => right.score - left.score)
        .map((post, index) => ({ rank: index + 1, ...post }));
};
export const getUserProfile = async (userId) => {
    const user = await prisma.user.findUnique({
        where: { id: userId },
    });
    if (!user) {
        throw new Error("User not found.");
    }
    const userPosts = await prisma.post.findMany({
        where: { authorId: userId },
        include: postInclude,
    });
    const totalLikes = userPosts.reduce((acc, post) => acc + post.likes.length, 0);
    const totalViews = userPosts.reduce((acc, post) => acc + post.views.length, 0);
    return {
        user: { id: user.id, username: user.username, email: user.email },
        totalPosts: userPosts.length,
        totalLikesReceived: totalLikes,
        totalViewsReceived: totalViews,
        posts: userPosts.map((post) => buildPostSummary(post, userId)),
    };
};
export const getDashboard = async (userId) => {
    const userPosts = await prisma.post.findMany({
        where: { authorId: userId },
        include: postInclude,
    });
    const totalLikes = userPosts.reduce((acc, post) => acc + post.likes.length, 0);
    const totalViews = userPosts.reduce((acc, post) => acc + post.views.length, 0);
    const bestPost = userPosts
        .map((post) => buildPostSummary(post, userId))
        .sort((left, right) => right.score - left.score)[0];
    return {
        totalPosts: userPosts.length,
        totalLikes,
        totalViews,
        bestPost: bestPost ?? null,
    };
};
