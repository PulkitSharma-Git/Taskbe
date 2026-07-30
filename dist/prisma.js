import { PrismaClient } from "../node_modules/.prisma/client/index.js";
import "dotenv/config";
export const prisma = new PrismaClient({
    datasources: {
        db: {
            url: process.env.DATABASE_URL,
        },
    },
});
export const getPrismaClient = async () => {
    return prisma;
};
