import { Router } from "express";
import { toggleSubscription, getUserChannelSubscribers, getSubscribedChannels } from "../controllers/subscription.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = Router();

//Public routes
router.route("/channel/:channelId/subscribers").get(getUserChannelSubscribers);
router.route("/user/:userId/channels").get(getSubscribedChannels);

//Secured routes
router.route("/channel/:channelId").post(verifyJWT, toggleSubscription);

export default router;
