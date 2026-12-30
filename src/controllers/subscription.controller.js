import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { Subscription } from "../models/subscription.model.js";
import { User } from "../models/user.model.js";


const toggleSubscription = asyncHandler(async (req, res) => {
    // 1) Retrieve channelId from request parameters and validate it
    // 2) Check whether the channel exists in the database
    // 3) Prevent the user from subscribing to their own channel
    // 4) Check whether the logged-in user has already subscribed to this channel
    // 5) If a subscription exists, delete it (unsubscribe). Otherwise, create a new Subscription document
    // 6) Return a response with the appropriate success message

    const { channelId } = req.params;

    if (!channelId) {
        throw new ApiError(400, "Channel ID is missing");
    }

    const channel = await User.findById(channelId);

    if (!channel) {
        throw new ApiError(404, "Channel does not exist");
    }

    if (channelId === req.user._id.toString()) {
        throw new ApiError(400, "You cannot subscribe to your own channel");
    }

    const subscriptionExists = await Subscription.findOne(
        {
            subscriber: req.user._id,
            channel: channelId
        }
    );

    if (subscriptionExists) {
        await Subscription.findByIdAndDelete(subscriptionExists._id);

        return res.
        status(200).
        json(
            new ApiResponse(
                200,
                {},
                "Channel unsubscribed successfully"
            )
        );
    }

    const subscription = await Subscription.create(
        {
            subscriber: req.user._id,
            channel: channelId
        }
    );

    return res.
    status(201).
    json(
        new ApiResponse(
            201,
            subscription,
            "Channel subscribed successfully"
        )
    );
});


const getUserChannelSubscribers = asyncHandler(async (req, res) => {
    // 1) Retrieve channelId from request parameters and validate it
    // 2) Check whether the channel exists in the database
    // 3) Retrieve all Subscription documents where the user is the channel
    // 4) Populate the subscriber details
    // 5) Return the list of subscribers

    const { channelId } = req.params;

    if (!channelId) {
        throw new ApiError(400, "Channel ID is missing");
    }

    const channel = await User.findById(channelId);

    if (!channel) {
        throw new ApiError(404, "Channel does not exist");
    }

    const subscribers = await Subscription.find(
        {
            channel: channelId
        }
    ).populate(
        {
            path: "subscriber",
            select: "username fullName avatar"
        }
    );

    return res.
    status(200).
    json(
        new ApiResponse(
            200,
            subscribers,
            "Channel subscribers fetched successfully"
        )
    );
});


const getSubscribedChannels = asyncHandler(async (req, res) => {
    // 1) Retrieve userId from request parameters and validate it
    // 2) Check whether the user exists in the database
    // 3) Retrieve all Subscription documents where the user is the subscriber
    // 4) Populate the channel details
    // 5) Return the list of subscribed channels

    const { userId } = req.params;

    if (!userId) {
        throw new ApiError(400, "User ID is missing");
    }

    const user = await User.findById(userId);

    if (!user) {
        throw new ApiError(404, "User does not exist");
    }

    const subscribedChannels = await Subscription.find(
        {
            subscriber: userId
        }
    ).populate(
        {
            path: "channel",
            select: "username fullName avatar"
        }
    );

    return res.
    status(200).
    json(
        new ApiResponse(
            200,
            subscribedChannels,
            "Subscribed channels fetched successfully"
        )
    );
});


export {toggleSubscription, getUserChannelSubscribers, getSubscribedChannels};
