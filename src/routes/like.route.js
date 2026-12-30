import { Router } from "express";
import { toggleVideoLike, toggleCommentLike, togglePostLike, getLikedVideos, getLikedPosts } from "../controllers/like.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = Router();

// All like routes require authentication
router.use(verifyJWT);

// Toggle likes
router.route("/video/:videoId").post(toggleVideoLike);
router.route("/comment/:commentId").post(toggleCommentLike);
router.route("/post/:postId").post(togglePostLike);

// Get liked content of logged-in user
router.route("/videos").get(getLikedVideos);
router.route("/posts").get(getLikedPosts);

export default router;
