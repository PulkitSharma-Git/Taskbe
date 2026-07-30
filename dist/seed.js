import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { prisma } from "./prisma.js";
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dataFilePath = path.join(__dirname, "../data/app-data.json");
async function seed() {
    console.log("Reading data from:", dataFilePath);
    if (!fs.existsSync(dataFilePath)) {
        console.log("No data file found to seed.");
        return;
    }
    const rawData = fs.readFileSync(dataFilePath, "utf8");
    const data = JSON.parse(rawData);
    console.log(`Found ${data.users.length} users, ${data.posts.length} posts, ${data.likes.length} likes, ${data.views.length} views.`);
    // Insert users
    console.log("Seeding users...");
    for (const user of data.users) {
        await prisma.user.upsert({
            where: { email: user.email },
            update: {
                username: user.username,
                password: user.password,
                createdAt: new Date(user.createdAt),
                updatedAt: new Date(user.updatedAt),
            },
            create: {
                id: user.id,
                username: user.username,
                email: user.email,
                password: user.password,
                createdAt: new Date(user.createdAt),
                updatedAt: new Date(user.updatedAt),
            },
        });
    }
    // Insert posts
    console.log("Seeding posts...");
    for (const post of data.posts) {
        await prisma.post.upsert({
            where: { id: post.id },
            update: {
                title: post.title,
                content: post.content,
                authorId: post.authorId,
                createdAt: new Date(post.createdAt),
                updatedAt: new Date(post.updatedAt),
            },
            create: {
                id: post.id,
                title: post.title,
                content: post.content,
                authorId: post.authorId,
                createdAt: new Date(post.createdAt),
                updatedAt: new Date(post.updatedAt),
            },
        });
    }
    // Insert likes
    console.log("Seeding likes...");
    for (const like of data.likes) {
        await prisma.like.upsert({
            where: { userId_postId: { userId: like.userId, postId: like.postId } },
            update: {
                createdAt: new Date(like.createdAt),
            },
            create: {
                id: like.id,
                userId: like.userId,
                postId: like.postId,
                createdAt: new Date(like.createdAt),
            },
        });
    }
    // Insert views
    console.log("Seeding views...");
    for (const view of data.views) {
        const existing = await prisma.view.findUnique({
            where: { id: view.id },
        });
        if (!existing) {
            await prisma.view.create({
                data: {
                    id: view.id,
                    postId: view.postId,
                    viewerId: view.viewerId ?? null,
                    createdAt: new Date(view.createdAt),
                },
            });
        }
    }
    console.log("Seeding completed successfully.");
}
seed()
    .catch((e) => {
    console.error("Error during seeding:", e);
    process.exit(1);
})
    .finally(async () => {
    await prisma.$disconnect();
});
