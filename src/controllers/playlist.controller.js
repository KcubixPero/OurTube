import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { Playlist } from "../models/playlist.model.js";
import { Video } from "../models/video.model.js";
import { User } from "../models/user.model.js";


const createPlaylist = asyncHandler(async (req, res) => {
    // 1) Retrieve name and description from request body
    // 2) Validate the playlist name
    // 3) Create a new playlist with the logged-in user as its owner
    // 4) Return the created playlist

    const { name, description } = req.body;

    if (!name || !name.trim()) {
        throw new ApiError(400, "Playlist name is required");
    }

    const playlist = await Playlist.create(
        {
            name: name.trim(),
            description: description?.trim(),
            owner: req.user._id
        }
    );

    return res.
    status(201).
    json(
        new ApiResponse(
            201,
            playlist,
            "Playlist created successfully"
        )
    );
});


const getUserPlaylists = asyncHandler(async (req, res) => {
    // 1) Retrieve userId from request parameters and validate it
    // 2) Check whether the user exists in the database
    // 3) Retrieve all playlists belonging to the specified user
    // 4) Populate the videos in each playlist
    // 5) Return the list of playlists

    const { userId } = req.params;

    if (!userId) {
        throw new ApiError(400, "User ID is missing");
    }

    const user = await User.findById(userId);

    if (!user) {
        throw new ApiError(404, "User does not exist");
    }

    const playlists = await Playlist.find(
        {
            owner: userId
        }
    ).populate(
        {
            path: "videos"
        }
    );

    return res.
    status(200).
    json(
        new ApiResponse(
            200,
            playlists,
            "User playlists fetched successfully"
        )
    );
});


const getPlaylistById = asyncHandler(async (req, res) => {
    // 1) Retrieve playlistId from request parameters and validate it
    // 2) Fetch the playlist from the database
    // 3) Check whether the playlist exists
    // 4) Populate the playlist owner and video details
    // 5) Return the playlist details

    const { playlistId } = req.params;

    if (!playlistId) {
        throw new ApiError(400, "Playlist ID is missing");
    }

    const playlist = await Playlist.findById(playlistId).
    populate(
        {
            path: "owner",
            select: "username fullName avatar"
        }
    ).
    populate(
        {
            path: "videos"
        }
    );

    if (!playlist) {
        throw new ApiError(404, "Playlist does not exist");
    }

    return res.
    status(200).
    json(
        new ApiResponse(
            200,
            playlist,
            "Playlist fetched successfully"
        )
    );
});


const addVideoToPlaylist = asyncHandler(async (req, res) => {
    // 1) Retrieve playlistId and videoId from request parameters and validate them
    // 2) Check whether the playlist exists
    // 3) Check whether the logged-in user owns the playlist
    // 4) Check whether the video exists
    // 5) Add the video to the playlist if it is not already present
    // 6) Return the updated playlist

    const { playlistId, videoId } = req.params;

    if (!playlistId || !videoId) {
        throw new ApiError(400, "Playlist ID or Video ID is missing");
    }

    const playlist = await Playlist.findById(playlistId);

    if (!playlist) {
        throw new ApiError(404, "Playlist does not exist");
    }

    if (!playlist.owner.equals(req.user._id)) {
        throw new ApiError(403, "You are not authorized to modify this playlist");
    }

    const video = await Video.findById(videoId);

    if (!video) {
        throw new ApiError(404, "Video does not exist");
    }

    if (playlist.videos.includes(videoId)) {
        throw new ApiError(409, "Video already exists in the playlist");
    }

    playlist.videos.push(videoId);

    await playlist.save();

    return res.
    status(200).
    json(
        new ApiResponse(
            200,
            playlist,
            "Video added to playlist successfully"
        )
    );
});


const removeVideoFromPlaylist = asyncHandler(async (req, res) => {
    // 1) Retrieve playlistId and videoId from request parameters and validate them
    // 2) Check whether the playlist exists
    // 3) Check whether the logged-in user owns the playlist
    // 4) Check whether the video exists in the playlist
    // 5) Remove the video from the playlist
    // 6) Return the updated playlist

    const { playlistId, videoId } = req.params;

    if (!playlistId || !videoId) {
        throw new ApiError(400, "Playlist ID or Video ID is missing");
    }

    const playlist = await Playlist.findById(playlistId);

    if (!playlist) {
        throw new ApiError(404, "Playlist does not exist");
    }

    if (!playlist.owner.equals(req.user._id)) {
        throw new ApiError(403, "You are not authorized to modify this playlist");
    }

    if (!playlist.videos.some((id) => id.equals(videoId))) {
        throw new ApiError(404, "Video does not exist in this playlist");
    }

    playlist.videos = playlist.videos.filter(
        (id) => !id.equals(videoId)
    );

    await playlist.save();

    return res.
    status(200).
    json(
        new ApiResponse(
            200,
            playlist,
            "Video removed from playlist successfully"
        )
    );
});


const deletePlaylist = asyncHandler(async (req, res) => {
    // 1) Retrieve playlistId from request parameters and validate it
    // 2) Check whether the playlist exists
    // 3) Check whether the logged-in user owns the playlist
    // 4) Delete the playlist from the database
    // 5) Return a success response

    const { playlistId } = req.params;

    if (!playlistId) {
        throw new ApiError(400, "Playlist ID is missing");
    }

    const playlist = await Playlist.findById(playlistId);

    if (!playlist) {
        throw new ApiError(404, "Playlist does not exist");
    }

    if (!playlist.owner.equals(req.user._id)) {
        throw new ApiError(403, "You are not authorized to delete this playlist");
    }

    await Playlist.findByIdAndDelete(playlistId);

    return res.
    status(200).
    json(
        new ApiResponse(
            200,
            {},
            "Playlist deleted successfully"
        )
    );
});


export {createPlaylist, getUserPlaylists, getPlaylistById, addVideoToPlaylist, removeVideoFromPlaylist, deletePlaylist};
