import "dotenv/config";
const createSeedData = () => ({
    users: [],
    posts: [],
    likes: [],
    views: [],
});
export const readData = () => {
    return createSeedData();
};
export const writeData = (_data) => {
    // The runtime now uses the environment-provided database connection string.
};
