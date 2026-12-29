import {asyncHandler} from '../utils/asyncHandler.js';
import {ApiError} from '../utils/ApiError.js';
import {Video} from "../models/video.model.js"
import {Comment} from '../models/comment.model.js';
import {ApiResponse} from '../utils/ApiResponse.js';

const addComment = asyncHandler(async(req,res) => {
    // 1)Extract videoId from req.params and validate it
    // 2)Check if the video actually exists in MongoDB
    // 2)Extract comment content from req.body and validate it
    // 3)Create comment object and save it to database
    // 4)Return a success response to the frontend

    const {videoId} = req.params;

    if(!videoId){
        throw new ApiError(400, "Video ID is missing");
    }

    const video = await Video.findById(videoId);

    if (!video) {
        throw new ApiError(404, "Video does not exist");
    }

    const {content} = req.body;

    if(!content?.trim()){
        throw new ApiError(400, "Content is required");
    }

    const comment = await Comment.create(
        {
            video: videoId,
            content: content.trim(),
            owner: req.user._id
        }
    );

    return res.
    status(201).
    json(
        new ApiResponse(
            201,
            comment,
            "Comment added successfully to the video"
        )
    )
});

const getVideoComments = asyncHandler(async(req,res) => {
    // 1) Extract videoId from req.params and validate it
    // 2) Check if the video actually exists in MongoDB
    // 3) Fetch all comments linked to this videoId
    // 4) Return a success response to the frontend

    const {videoId} = req.params;

    if(!videoId){
        throw new ApiError(400, "Video ID is missing");
    }

    const video = await Video.findById(videoId);

    if(!video){
        throw new ApiError(404, "Video does not exist");
    }

    const comments = await Comment.find({video : videoId}).populate("owner", "username fullName avatar");

    return res.
    status(200).
    json(
        new ApiResponse(
            200,
            comments,
            "Comments fetched successfully"
        )
    )
})

const updateComment = asyncHandler(async(req,res) => {
    // 1) Extract commentId from req.params and validate it
    // 2) Extract updated content from req.body and validate it
    // 3) Find the comment using findById and validate it
    // 4) Verify that the logged-in user owns the comment; otherwise, throw a 403 error
    // 5) Update the comment using findByIdAndUpdate
    // 6) Return the updated comment with a success response

    const {commentId} = req.params;

    if(!commentId){
        throw new ApiError(400, "Invalid comment ID")
    }

    const {newContent} = req.body;

    if(!newContent?.trim()){
        throw new ApiError(400, "Content cannot be empty");
    }

    const comment = await Comment.findById(commentId);

    if(!comment){
        throw new ApiError(404, "Comment does not exist");
    }

    if(!comment.owner.equals(req.user._id)){
        throw new ApiError(403, "Access denied: You do not have the permission to update the comment");
    }

    if(newContent.trim() === comment.content){
        throw new ApiError(400, "Add a change to update the content");
    }

    const updatedComment = await Comment.findByIdAndUpdate(
        commentId,
        {
            $set: 
            {
                content: newContent.trim()
            }
        },
        {
            new: true,
            runValidators: true
        }
    );

    return res.
    status(200).
    json(
        new ApiResponse(
            200,
            updatedComment,
            "Comment updated successfully"
        )
    );
});

const deleteComment = asyncHandler(async(req,res) => {
    // 1) Extract commentId from req.params and validate it
    // 2) Find the comment using findById and validate it
    // 3) Verify that the logged-in user owns the comment; otherwise, throw a 403 error
    // 4) Delete the comment using findByIdAndDelete
    // 6) Return the deleted comment with a success response

    const {commentId} = req.params;

    if(!commentId){
        throw new ApiError(400, "Invalid comment ID");
    }

    const comment = await Comment.findById(commentId);

    if(!comment){
        throw new ApiError(404, "Comment does not exist");
    }

    if(!comment.owner.equals(req.user._id)){
        throw new ApiError(403, "Access denied: You do not have the permission to delete the comment");
    }

    const deletedComment = await Comment.findByIdAndDelete(commentId);

    if(!deletedComment){
        throw new ApiError(500, "Something went wrong while deleting the comment");
    }

    return res.
    status(200).
    json(
        new ApiResponse(
            200,
            deletedComment,
            "Comment deleted Successfully"
        )
    )
})

export {addComment, getVideoComments, updateComment, deleteComment};