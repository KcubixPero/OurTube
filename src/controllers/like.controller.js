import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { Like } from "../models/like.model.js";
import { Video } from "../models/video.model.js";
import { Comment } from "../models/comment.model.js";
import { Post } from "../models/post.model.js";


const toggleVideoLike = asyncHandler(async (req, res) => {
    // 1) Retrieve videoId from request parameters and validate it
    // 2) Check whether the video exists in the database
    // 3) Check whether the logged-in user has already liked this video
    // 4) If a like exists, delete it (unlike). Otherwise, create a new Like document
    // 5) Return a response with the appropriate success message

    const { videoId } = req.params;

    if (!videoId) {
        throw new ApiError(400, "Video ID is missing");
    }

    const video = await Video.findById(videoId);

    if (!video) {
        throw new ApiError(404, "Video does not exist");
    }

    const likeExists = await Like.findOne(
        {
            video: videoId,
            likedBy: req.user._id
        }
    );

    if (likeExists) {
        await Like.findByIdAndDelete(likeExists._id);

        return res.
        status(200).
        json(
            new ApiResponse(
                200, 
                {}, 
                "Video unliked successfully"
            )
        );
    }

    const like = await Like.create(
        {
            video: videoId,
            likedBy: req.user._id
        }
    );

    return res.
    status(201).
    json(
        new ApiResponse(
            201, 
            like, 
            "Video liked successfully"
        )
    );
});

const toggleCommentLike = asyncHandler(async (req, res) => {
    // 1) Retrieve commentId from request parameters and validate it
    // 2) Check whether the comment exists in the database
    // 3) Check whether the logged-in user has already liked this comment
    // 4) If a like exists, delete it (unlike). Otherwise, create a new Like document
    // 5) Return a response with the appropriate success message

    const { commentId } = req.params;

    if (!commentId) {
        throw new ApiError(400, "Comment ID is missing");
    }

    const comment = await Comment.findById(commentId);

    if (!comment) {
        throw new ApiError(404, "Comment does not exist");
    }

    const likeExists = await Like.findOne(
        {
            comment: commentId,
            likedBy: req.user._id
        }
    );

    if (likeExists) {
        await Like.findByIdAndDelete(likeExists._id);

        return res.
        status(200).
        json(
            new ApiResponse(
                200, 
                {}, 
                "Comment unliked successfully"
            )
        );
    }

    const like = await Like.create(
        {
            comment: commentId,
            likedBy: req.user._id
        }
    );

    return res.
    status(201).
    json(
        new ApiResponse(
            201, 
            like, 
            "Comment liked successfully"
        )
    );
});

const togglePostLike = asyncHandler(async (req, res) => {
    // 1) Retrieve postId from request parameters and validate it
    // 2) Check whether the post exists in the database
    // 3) Check whether the logged-in user has already liked this post
    // 4) If a like exists, delete it (unlike). Otherwise, create a new Like document
    // 5) Return a response with the appropriate success message

    const { postId } = req.params;

    if (!postId) {
        throw new ApiError(400, "Post ID is missing");
    }

    const post = await Post.findById(postId);

    if (!post) {
        throw new ApiError(404, "Post does not exist");
    }

    const likeExists = await Like.findOne(
        {
            post: postId,
            likedBy: req.user._id
        }
    );

    if (likeExists) {
        await Like.findByIdAndDelete(likeExists._id);

        return res.
        status(200).
        json(
            new ApiResponse(
                200, 
                {}, "Post unliked successfully"
            )
        );
    }

    const like = await Like.create(
        {
            post: postId,
            likedBy: req.user._id
        }
    );

    return res.
    status(201).
    json(
        new ApiResponse(
            201, 
            like, 
            "Post liked successfully"
        )
    );
});

const getLikedVideos = asyncHandler(async (req, res) => {
    // 1) Retrieve all Like documents belonging to the logged-in user
    // 2) Filter only those Like documents that reference a video
    // 3) Populate the video details and its owner's basic information
    // 4) Return the list of liked videos

    const likedVideos = await Like.find(
        {
            likedBy: req.user._id,
            video: 
            { 
                $ne: null 
            }
        }
    ).populate(
        {
            path: "video",
            populate: 
            {
                path: "owner",
                select: "username fullName avatar"
            }
        }
    );

    return res.
    status(200).
    json(
        new ApiResponse(
            200, 
            likedVideos, 
            "Liked videos fetched successfully"
        )
    );
});

const getLikedPosts = asyncHandler(async (req, res) => {
    // 1) Retrieve all Like documents belonging to the logged-in user
    // 2) Filter only those Like documents that reference a post
    // 3) Populate the post details and its owner's basic information
    // 4) Return the list of liked posts

    const likedPosts = await Like.find(
        {
            likedBy: req.user._id,
            post: 
            { 
                $ne: null 
            }
        }
    ).populate(
        {
            path: "post",
            populate: 
            {
                path: "owner",
                select: "username fullName avatar"
            }
        }
    );

    return res.
    status(200).
    json(
        new ApiResponse(
            200, 
            likedPosts, 
            "Liked posts fetched successfully"
        )
    );
});


export {toggleVideoLike,toggleCommentLike,togglePostLike,getLikedVideos,getLikedPosts};
