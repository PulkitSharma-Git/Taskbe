import "dotenv/config";
import type { AppData } from "./types.js";

const createSeedData = (): AppData => ({
  users: [],
  posts: [],
  likes: [],
  views: [],
});

export const readData = (): AppData => {
  return createSeedData();
};

export const writeData = (_data: AppData): void => {
  // The runtime now uses the environment-provided database connection string.
};
