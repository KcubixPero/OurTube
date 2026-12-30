import { Router } from "express";
import { upload } from "../middlewares/multer.middleware.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { optionalVerifyJWT } from "../middlewares/optionalAuth.middleware.js";
import { publishVideo, getVideoById, getAllVideos, getUserChannelVideos, updateVideo, updateThumbnail, deleteVideo, togglePublishStatus } from "../controllers/video.controller.js";

const router = Router();

// Public routes
router.route("/").get(getAllVideos);
router.route("/user/:userId").get(getUserChannelVideos);
router.route("/:videoId").get(optionalVerifyJWT, getVideoById);

// Secured routes
router.route("/").post(
    verifyJWT,
    upload.fields([
        {
            name: "videoFile",
            maxCount: 1
        },
        {
            name: "thumbnail",
            maxCount: 1
        }
    ]),
    publishVideo
);

router.route("/:videoId").patch(verifyJWT, updateVideo);
router.route("/:videoId").delete(verifyJWT, deleteVideo);
router.route("/:videoId/thumbnail").patch(verifyJWT,upload.single("thumbnail"),updateThumbnail);
router.route("/:videoId/publish").patch(verifyJWT,togglePublishStatus);

export default router;