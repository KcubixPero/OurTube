import { Router } from "express";
import { createPlaylist, getUserPlaylists, getPlaylistById, addVideoToPlaylist, removeVideoFromPlaylist, deletePlaylist } from "../controllers/playlist.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = Router();

//Public routes
router.route("/user/:userId").get(getUserPlaylists);
router.route("/:playlistId").get(getPlaylistById);

//Secured routes
router.route("/").post(verifyJWT, createPlaylist);
router.route("/:playlistId").delete(verifyJWT, deletePlaylist);
router.route("/:playlistId/videos/:videoId").post(verifyJWT, addVideoToPlaylist);
router.route("/:playlistId/videos/:videoId").delete(verifyJWT, removeVideoFromPlaylist);

export default router;
