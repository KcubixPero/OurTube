import {asyncHandler} from '../utils/asyncHandler.js';
import {ApiError} from '../utils/ApiError.js';
import {Post} from '../models/post.model.js';
import {ApiResponse} from '../utils/ApiResponse.js';

const addPost = asyncHandler(async(req,res) => {
    // 1) Retrieve content from req.body and validate it
    // 2) Create post object and save it to the database
    // 3) Return a response with a created message (201)

    const {content} = req.body;

    if(!content?.trim()){
        throw new ApiError(400, "Content is required");
    }

    const post = await Post.create(
        {
            content: content.trim(),
            owner: req.user._id
        }
    );

    return res.
    status(201).
    json(
        new ApiResponse(
            201,
            post,
            "New post created successfully"
        )
    );
});

const getAllPosts = asyncHandler(async(req,res) => {
    // 1) Fetch all posts from the database
    // 2) Populate owner details
    // 3) Return all posts with a success response

    const posts = await Post.find()
        .populate("owner", "username fullName avatar");

    return res.
    status(200).
    json(
        new ApiResponse(
            200,
            posts,
            "Posts fetched successfully"
        )
    );
});

const getPostById = asyncHandler(async(req,res) => {
    // 1) Extract postId from req.params and validate it
    // 2) Find the post using findById
    // 3) Check whether the post exists
    // 4) Return the post with a success response

    const {postId} = req.params;

    if(!postId){
        throw new ApiError(400, "Post ID is missing");
    }

    const post = await Post.findById(postId).populate("owner", "username fullName avatar");

    if(!post){
        throw new ApiError(404, "Post does not exist");
    }

    return res.
    status(200).
    json(
        new ApiResponse(
            200,
            post,
            "Post fetched successfully"
        )
    );
});

const getAllUserPosts = asyncHandler(async(req,res) => {
    // 1) Extract userId from req.params and validate it
    // 2) Fetch all posts belonging to the specified user
    // 3) Return the posts with a success response

    const {userId} = req.params;

    if(!userId){
        throw new ApiError(400, "User ID is missing");
    }

    const posts = await Post.find({owner: userId}).populate("owner", "username fullName avatar");

    return res.
    status(200).
    json(
        new ApiResponse(
            200,
            posts,
            "User posts fetched successfully"
        )
    );
});

const getMyPosts = asyncHandler(async(req,res) => {
    // 1) Retrieve the logged-in user's ID from req.user
    // 2) Fetch all posts belonging to the logged-in user
    // 3) Return the posts with a success response

    const posts = await Post.find({owner: req.user._id}).populate("owner", "username fullName avatar");

    return res.
    status(200).
    json(
        new ApiResponse(
            200,
            posts,
            "Your posts fetched successfully"
        )
    );
});

const updatePost = asyncHandler(async(req,res) => {
    // 1) Extract postId from req.params and validate it
    // 2) Extract updated content from req.body and validate it
    // 3) Find the post and check whether it exists
    // 4) Verify that the logged-in user owns the post
    // 5) Update the post using findByIdAndUpdate
    // 6) Return the updated post with a success response

    const {postId} = req.params;

    if(!postId){
        throw new ApiError(400, "Post ID is missing");
    }

    const {content} = req.body;

    if(!content?.trim()){
        throw new ApiError(400, "Content cannot be empty");
    }

    const post = await Post.findById(postId);

    if(!post){
        throw new ApiError(404, "Post does not exist");
    }

    if(!post.owner.equals(req.user._id)){
        throw new ApiError(403, "Access denied: You do not have permission to update this post");
    }

    if(content.trim() === post.content){
        throw new ApiError(400, "Add a change to update the content");
    }

    const updatedPost = await Post.findByIdAndUpdate(
        postId,
        {
            $set: 
            {
                content: content.trim()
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
            updatedPost,
            "Post updated successfully"
        )
    );
});

const deletePost = asyncHandler(async(req,res) => {
    // 1) Extract postId from req.params and validate it
    // 2) Find the post and check whether it exists
    // 3) Verify that the logged-in user owns the post
    // 4) Delete the post using findByIdAndDelete
    // 5) Return the deleted post with a success response

    const {postId} = req.params;

    if(!postId){
        throw new ApiError(400, "Post ID is missing");
    }

    const post = await Post.findById(postId);

    if(!post){
        throw new ApiError(404, "Post does not exist");
    }

    if(!post.owner.equals(req.user._id)){
        throw new ApiError(403, "Access denied: You do not have permission to delete this post");
    }

    const deletedPost = await Post.findByIdAndDelete(postId);

    if(!deletedPost){
        throw new ApiError(500, "Something went wrong while deleting the post");
    }

    return res.
    status(200).
    json(
        new ApiResponse(
            200,
            deletedPost,
            "Post deleted successfully"
        )
    );
});

export {addPost, getAllPosts, getPostById, getAllUserPosts, getMyPosts, updatePost, deletePost};
