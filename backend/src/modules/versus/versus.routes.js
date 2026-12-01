// versus.routes.js
import express from "express";
import { verifyToken } from "../../middleware/authMiddleware.js";
import { handleGetMatchHistory } from "./versus.controller.js";

const router = express.Router();
router.get("/history", verifyToken, handleGetMatchHistory);
export default router;