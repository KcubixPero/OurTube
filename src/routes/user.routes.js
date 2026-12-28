import { Router } from "express";
import { loginUser, registerUser, logoutUser, refreshAcessToken, changePassword, getCurrentUser, updateCredentials, changeAvatar, changeCoverImage, getUserChannelProfie, getWatchHistory } from "../controllers/user.controller.js";
import { upload } from "../middlewares/multer.middleware.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = Router();

router.route("/register").post(
    upload.fields([
        { 
            name: "avatar", 
            maxCount: 1 },
        { 
            name: "coverImage", 
            maxCount: 1 
        }
    ]),
    registerUser);

router.route("/login").post(loginUser);

//secured routes

router.route("/logout").post(verifyJWT, logoutUser);
router.route("/refresh-token").post(refreshAcessToken);
router.route("/change-password").patch(verifyJWT, changePassword);
router.route("/current-user").get(verifyJWT, getCurrentUser);
router.route("/update-credentials").patch(verifyJWT,updateCredentials);
router.route("/change-avatar").patch(verifyJWT, upload.single("avatar"), changeAvatar);
router.route("/change-cover-image").patch(verifyJWT, upload.single("coverImage"), changeCoverImage);
router.route("/c/:username").get(verifyJWT, getUserChannelProfie);
router.route("/history").get(verifyJWT, getWatchHistory);

export default router