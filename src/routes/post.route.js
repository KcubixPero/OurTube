import { Router } from "express";
import { addPost, getAllPosts, getPostById, getAllUserPosts, getMyPosts, updatePost, deletePost } from "../controllers/post.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = Router();

// Public routes
router.route("/").get(getAllPosts);
router.route("/:postId").get(getPostById);
router.route("/user/:userId").get(getAllUserPosts);

// Secured routes
router.route("/").post(verifyJWT, addPost);
router.route("/me").get(verifyJWT, getMyPosts);
router.route("/:postId").patch(verifyJWT, updatePost);
router.route("/:postId").delete(verifyJWT, deletePost);

export default router;
