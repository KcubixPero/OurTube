import {asyncHandler} from '../utils/asyncHandler.js';
import {ApiError} from '../utils/ApiError.js';
import {Video} from '../models/video.model.js';
import {ApiResponse} from '../utils/ApiResponse.js';
import {uploadOnCloudinary, deleteFromCloudinary} from '../utils/cloudinary.js';
import { User } from '../models/user.model.js';

const publishVideo = asyncHandler(async (req, res) => {
    // 1)Get video details 
    // 2)Check for the details
    // 3)Upload video and thumbnail url to cloudinary
    // 4)Create video object and save it to database
    // 5)Return response to frontend

    const { title, description, isPublished } = req.body;

    if (!title?.trim() || !description?.trim()) {
        throw new ApiError(400, "Title and description are required");
    }

    const videoLocalPath = req.files?.videoFile?.[0]?.path;
    const thumbnailLocalPath = req.files?.thumbnail?.[0]?.path;

    if (!videoLocalPath) {
        throw new ApiError(400, "Video is required");
    }

    if (!thumbnailLocalPath) {
        throw new ApiError(400, "Thumbnail is required");
    }

    const videoFile = await uploadOnCloudinary(videoLocalPath);
    const thumbnail = await uploadOnCloudinary(thumbnailLocalPath);

    if (!videoFile) {
        throw new ApiError(500, "Failed to upload video");
    }

    if (!thumbnail) {
        throw new ApiError(500, "Failed to upload thumbnail");
    }

    const video = await Video.create({
        videoFile: videoFile.url,
        thumbnail: thumbnail.url,
        title,
        description,
        duration: videoFile.duration,
        views: 0,
        isPublished: isPublished ?? false,
        owner: req.user._id
    });

    if (!video) {
        throw new ApiError(500, "Failed to save video");
    }

    return res.status(201).json(
        new ApiResponse(
            201,
            video,
            "Video uploaded successfully!"
        )
    );
});


const getVideoById = asyncHandler(async (req, res) => {
    // 1) Validate video ID
    // 2) Fetch video from database
    // 3) Check access permissions for unpublished videos
    // 4) Increment video views by 1
    // 5) Return updated video details

    const { videoId } = req.params;

    if (!videoId) {
        throw new ApiError(400, "Video ID is missing");
    }

    const video = await Video.findById(videoId);

    if (!video) {
        throw new ApiError(404, "Video does not exist");
    }

    if (!video.isPublished) {
        if (!req.user || !video.owner.equals(req.user._id)) {
            throw new ApiError(403, "Access denied for the video");
        }
    }

    const updatedVideo = await Video.findByIdAndUpdate(
        videoId,
        {
            $inc: { views: 1 }
        },
        {
            new: true
        }
    );

    return res.status(200).json(
        new ApiResponse(
            200,
            updatedVideo,
            "Video fetched successfully"
        )
    );
});


const getAllVideos = asyncHandler(async(req,res) => {
    // 1) Fetch all published videos
    // 2) Populate owner details
    // 3) Return API response

    const videos = await Video.find({ isPublished: true }).populate("owner", "username fullName avatar");

    return res.
    status(200).json(
        new ApiResponse(
            200,
            videos,
            "Fetched all published videos"
        )
    );
});

const getUserChannelVideos = asyncHandler(async (req, res) => {
    // 1. Extract userId from req.params and validate it.
    // 2. Check whether the user exists in the database.
    // 3. Fetch all published videos belonging to that user.
    // 4. Populate the owner's relevant details.
    // 5. Return the videos with a success response.

    const {userId} = req.params;

    if (!userId) {
        throw new ApiError(400, "User ID is missing");
    }

    const user = await User.findById(userId);

    if (!user) {
        throw new ApiError(404, "User does not exist");
    }

    const videos = await Video.find(
        {
        owner: userId,
        isPublished: true
        }
    ).populate("owner", "username fullName avatar");

    return res.
    status(200).
    json(
        new ApiResponse(
            200,
            videos,
            "All videos of the user fetched successfully"
        )
    );
});

const updateVideo = asyncHandler(async(req,res) => {
    // 1. Extract videoId from req.params and validate it.
    // 2. Extract title and description from req.body.
    // 3. Check that at least one field is provided for updating.
    // 4. Find the video in MongoDB using findById().
    // 5. Check whether the video exists; if not, throw a 404 error.
    // 6. Verify that the logged-in user owns the video; otherwise, throw a 403 error.
    // 7. Create an updateFields object and add only the provided, non-empty fields.
    // 8. Update the video using findByIdAndUpdate(), with new: true and runValidators: true.
    // 9. Return the updated video with a success response.

    const {videoId} = req.params;

    if (!videoId) {
        throw new ApiError(400, "Video ID is missing");
    }

    const {title, description} = req.body;

    if(!(title?.trim() || description?.trim())){
        throw new ApiError(400, "You need to update atleast one field");
    }

    const video = await Video.findById(videoId);

    if (!video) {
        throw new ApiError(404, "Video does not exist");
    }

    if (!video.owner.equals(req.user._id)) {
        throw new ApiError(403, "You are not authorized to update this video");
    }

    const updateFields = {};

    if (title?.trim()) 
        updateFields.title = title.trim();

    if (description?.trim()) 
        updateFields.description = description.trim();

    const updatedVideo = await Video.findByIdAndUpdate(
            videoId,
            {
                $set: updateFields
            },
            {
                new: true,
                runValidators: true
            }
        );     

    return res
    .status(200)
    .json(
        new ApiResponse(
            200, updatedVideo, "Video details updated successfully"
        )
    );
});

const updateThumbnail = asyncHandler(async(req,res) => {
    // 1) Extract videoId from req.params and validate it
    // 2) Extract thumbnail from req.body and validate it
    // 3) Find the video in MongoDB using findById
    // 4) Check whether the video exists
    // 5) Verify that the logged-in user owns the video; otherwise, throw a 403 error.
    // 6) Upload the new thumbnail in cloudinary using uploadOnCloudinary and delete the old one using deleteFromCloudinary
    // 7) Update the url in MongoDB using findByIdAndUpdate
    // 8) Return the update video with a success response

    const { videoId } = req.params;

    if(!videoId){
        throw new ApiError(400, "Video ID is missing");
    }

    const thumbnailLocalPath = req.files?.thumbnail?.[0]?.path;

    if(!thumbnailLocalPath){
        throw new ApiError(400, "Thumbnail is required");
    }

    const video = await Video.findById(videoId);

    if(!video){
        throw new ApiError(404, "Video does not exist");
    }

    if(!video.owner.equals(req.user._id)){
        throw new ApiError(403, "Access denied: You do not have the permission to update the thumbnail of the video");
    }

    const oldThumbnailPublicId = video.thumbnailPublicId;
    const thumbnail = await uploadOnCloudinary(thumbnailLocalPath);
    
    if(!thumbnail.url) {
        throw new ApiError(400, "Failed to upload the thumbnail");
    }
    
    const updatedThumbnailVideo = await Video.findByIdAndUpdate(
        videoId,
        {
            $set: 
            {
                thumbnail: thumbnail.url,
                thumbnailPublicId: thumbnail.public_id
            }
        },
        {
            new: true,
            runValidators: true
        }
    )
    
    if(oldThumbnailPublicId){
        await deleteFromCloudinary(oldThumbnailPublicId);
    }

    return res.
    status(200).
    json(
        new ApiResponse(
            200,
            updatedThumbnailVideo,
            "Thumbnail updated successfully"
        )
    );
});

const deleteVideo = asyncHandler(async (req, res) => {
    // 1. Extract videoId from req.params and validate it.
    // 2. Find the video in the database.
    // 3. Check whether the video exists.
    // 4. Verify that the logged-in user owns the video.
    // 5. Extract the Cloudinary public IDs for the video and thumbnail.
    // 6. Delete both assets from Cloudinary.
    // 7. Delete the video document from MongoDB.
    // 8. Return the deleted video with a success response.

    const {videoId} = req.params;

    if (!videoId) {
        throw new ApiError(400, "Video ID is missing");
    }

    const video = await Video.findById(videoId);

    if (!video) {
        throw new ApiError(404, "Video does not exist");
    }

    if (!video.owner.equals(req.user._id)) {
        throw new ApiError(403, "Access denied: You are not allowed to delete this video");
    }

    // These fields should contain Cloudinary public IDs.
    const videoPublicId = video.videoFile;
    const thumbnailPublicId = video.thumbnail;

    const videoDeleted = await deleteFromCloudinary(videoPublicId, "video");
    const thumbnailDeleted = await deleteFromCloudinary(thumbnailPublicId, "image");

    if (!videoDeleted) {
        throw new ApiError(500, "Failed to delete the video from Cloudinary");
    }

    if (!thumbnailDeleted) {
        throw new ApiError(500, "Failed to delete the thumbnail from Cloudinary");
    }

    const deletedVideo = await Video.findByIdAndDelete(videoId);

    if (!deletedVideo) {
        throw new ApiError(500, "Something went wrong while deleting the video");
    }

    return res.status(200).json(
        new ApiResponse(
            200,
            deletedVideo,
            "Video deleted successfully"
        )
    );
});

const togglePublishStatus = asyncHandler(async (req, res) => {
    // 1. Extract videoId from req.params and validate it.
    // 2. Find the video in the database.
    // 3. Check whether the video exists.
    // 4. Verify that the logged-in user owns the video.
    // 5. Reverse the current isPublished value.
    // 6. Save the updated video document.
    // 7. Return the updated video with a success response.

    const { videoId } = req.params;

    if (!videoId) {
        throw new ApiError(400, "Video ID is missing");
    }

    const video = await Video.findById(videoId);

    if (!video) {
        throw new ApiError(404, "Video does not exist");
    }

    if (!video.owner.equals(req.user._id)) {
        throw new ApiError(403, "Access denied: You do not have permission to toggle the publish status");
    }

    video.isPublished = !video.isPublished;

    const togglePublishVideo = await video.save();

    if (!togglePublishVideo) {
        throw new ApiError(500, "Something went wrong while toggling the publish status");
    }

    return res.status(200).json(
        new ApiResponse(
            200,
            togglePublishVideo,
            "Successfully toggled the publish status"
        )
    );
});
export {publishVideo, getVideoById, getAllVideos, getUserChannelVideos, updateVideo, updateThumbnail, deleteVideo, togglePublishStatus};