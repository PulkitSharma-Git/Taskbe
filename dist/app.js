import express from "express";
import cors from "cors";
const app = express();
app.use(cors());
app.use(express.json());
app.get("/", (_, res) => {
    res.json({
        message: "Backend running"
    });
});
export default app;
//# sourceMappingURL=app.js.map