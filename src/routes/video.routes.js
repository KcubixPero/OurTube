import { Router } from "express";
import { upload } from "../middlewares/multer.middleware.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { optionalVerifyJWT } from "../middlewares/optionalAuth.middleware.js";
import { publishVideo, getVideoById, getAllVideos, updateVideo, updateThumbnail, deleteVideo, togglePublishStatus } from "../controllers/video.controller.js";

const router = Router();

router.route("/getAllVideos").get(getAllVideos);

//secured routes
router.route("/publishVideo").post(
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

router.route("/v/:videoId").get(optionalVerifyJWT, getVideoById);
router.route("/update/:videoId").patch(verifyJWT, updateVideo);
router.route("/updateThumbnail/:videoId").patch(verifyJWT, updateThumbnail);
router.route("/delete/:videoId").delete(verifyJWT, deleteVideo);
router.route("/publishStatus/:videoId").patch(verifyJWT, togglePublishStatus);

export default router;