import {asyncHandler} from '../utils/asyncHandler.js';
import {ApiError} from '../utils/ApiError.js';
import {User} from '../models/user.model.js';
import {uploadOnCloudinary} from '../utils/cloudinary.js';
import {ApiResponse} from '../utils/ApiResponse.js';
import jwt from 'jsonwebtoken';
import fs from 'fs';

const generateAccessAndRefreshTokens = async (userId) => {
    try{
        const user = await User.findById(userId);
        const accessToken = user.generateAccessToken();
        const refreshToken = user.generateRefreshToken();

        user.refreshToken = refreshToken; //Put the refresh token in the database
        await user.save({validBeforeSave: false}); //Save it in the database and dont validate so fields like password not required

        return {accessToken, refreshToken};

    } catch(error) {
        throw new ApiError(500, "Something went wrong while generating access and refresh tokens");
    }
};

const registerUser = asyncHandler(async (req, res) => {
    try {
    // Your registration logic here
    // 1)Get user details from frontend
    // 2)Validate user details(Not empty)
    // 3)Check if user already exists: username, email
    // 4)Check for images, avatar
    // 5)Upload images to cloudinary
    // 6)create user object and save to database
    // 7)Remove password and refresh token from user object before sending response
    // 8)Return response to frontend

    const {username, email, fullName, password} = req.body;
    console.log("EMAIL: ", email);

    if(!username || !email || !fullName || !password) {
        throw new ApiError(400, "All fields are required");
    }

    const userExists = await User.findOne(
        {$or: [{username}, {email}]
    });
    
    if(userExists) {
        throw new ApiError(409, "User already exists");
    }

    const avatarLocalPath = req.files?.avatar?.[0]?.path;
    const coverImageLocalPath = req.files?.coverImage?.[0]?.path;

    if(!avatarLocalPath){
        throw new ApiError(400, "Avatar image is required");
    }

    const avatar = await uploadOnCloudinary(avatarLocalPath);
    const coverImage = await uploadOnCloudinary(coverImageLocalPath);

    if(!avatar) {
        throw new ApiError(500, "Failed to upload avatar image");
    }

    const user = await User.create({
        username: username.toLowerCase(),
        email,
        fullName,
        avatar: avatar.url,
        coverImage: coverImage?.url || "", // Set to empty string if coverImage is not provided
        password
    });

    const createdUser = await User.findById(user._id).select("-password -refreshToken"); 
    // Exclude password and refreshToken from the response

    if(!createdUser) {
        throw new ApiError(500, "Something went wrong while registering the user");
    }

    return res.status(201).json(
        new ApiResponse(200, "User registered successfully", createdUser)
    )

    } finally {
        // Delete locally saved temporary files
        const files = [
            req.files?.avatar?.[0]?.path,
            req.files?.coverImage?.[0]?.path
        ];

        files.forEach((file) => {
            if (file && fs.existsSync(file)) {
                fs.unlinkSync(file);
                console.log("Temporary file deleted:", file);
            }
        });
    }
});

const loginUser = asyncHandler(async (req, res) => {
    // req -> body -> username or email
    // find the user
    // password check
    // access and refresh token generation
    // send cookies

    const {username, email, password} = req.body;

    if(!(username || email)){
        throw new ApiError(400, "username or email is required");
    }

    const user = await User.findOne({
        $or:[{username}, {email}]
    })

    if(!user){
        throw new ApiError(404, "User does not exists");
    }
    
    const isPasswordValid = await user.isPasswordCorrect(password);

    if(!isPasswordValid){
        throw new ApiError(401, "Password is incorrect");
    }

    const {accessToken, refreshToken} = await generateAccessAndRefreshTokens(user._id);
    const loggedInUser = await User.findById(user._id).select("-password -refreshToken");

    const options = {
        httpOnly: true,
        secure: true
    } //Cookie options to make so only server side can modify cookies, frontend can only see the cookies

    return res
    .status(200)
    .cookie("accessToken", accessToken, options)
    .cookie("refreshToken", refreshToken, options)
    .json(
        new ApiResponse(
            200, {
                user: loggedInUser, accessToken, refreshToken
            },
            "User logged in successfully"
        )
    );
});

const logoutUser = asyncHandler(async (req, res) => {
    await User.findByIdAndUpdate(req.user._id, {refreshToken: ""}); //Remove the refresh token from the database

    const options = {
        httpOnly: true,
        secure: true
    } //Cookie options to make so only server side can modify cookies, frontend can only see the cookies

    return res
    .status(200)
    .clearCookie("accessToken", options)
    .clearCookie("refreshToken", options)
    .json(
        new ApiResponse(
            200, null, "User logged out successfully"
        )
    );
});

const refreshAcessToken = asyncHandler(async (req, res) => {
    const incomingRefreshToken = req.cookies?.refreshToken || req.body.refreshAcessToken;

    if(!incomingRefreshToken) {
        throw new ApiError(401, "Refresh token is required");
    }

    const decodedToken = jwt.verify(
        incomingRefreshToken, 
        process.env.REFRESH_TOKEN_SECRET
    );

    const user = await User.findById(decodedToken?._id);

    if(!user){
        throw new ApiError(401, "Invalid refresh token");
    }

    if(incomingRefreshToken !== user.refreshToken){
        throw new ApiError(401, "Refresh token does not match");
    }

    const options = {
        httpOnly: true,
        secure: true
    } //Cookie options to make so only server side can modify cookies, frontend can only see the cookies

    const {accessToken, refreshToken} = await generateAccessAndRefreshTokens(user._id);

    return res
    .status(200)
    .cookie("accessToken", accessToken, options)
    .cookie("refreshToken", refreshToken, options)
    .json(
        new ApiResponse(
            200, {
                accessToken, refreshToken
            },
            "Access token refreshed successfully"
        )
    );
});

const changePassword = asyncHandler(async (req, res) => {
    const {oldPassword, newPassword} = req.body;

    if(!oldPassword || !newPassword){
        throw new ApiError(400, "Old password and new password are required");
    }

    const user = await User.findById(req.user?._id);

    if(!user){
        throw new ApiError(404, "User not found");
    }
    
    const isOldPasswordValid = await user.isPasswordCorrect(oldPassword);

    if(!isOldPasswordValid){
        throw new ApiError(401, "Old password is incorrect");
    }

    user.password = newPassword;
    await user.save({validateBeforeSave: false}); //Validate the password before saving

    return res
    .status(200)
    .json(
        new ApiResponse(
            200, {}, "Password changed successfully"
        )
    );
});

const getCurrentUser = asyncHandler(async (req, res) => {
    return res
    .status(200)
    .json(
        new ApiResponse(
            200, req.user, "Current user retrieved successfully"
        )
    );
});

const updateCredentials = asyncHandler(async (req, res) => {
    const {email, fullName} = req.body;

    if(!email && !fullName){
        throw new ApiError(400, "Email or full name is required");
    }

    const user = await User.findByIdAndUpdate(
        req.user?._id,
        {
            $set: {
                fullName: fullName,
                email: email
            }
        },
        {new: true}
    );

    return res
    .status(200)
    .json(
        new ApiResponse(
            200, user, "User credentials updated successfully"
        )
    );
});

const updateAvatar = asyncHandler(async (req, res) => {
    const avatarLocalPath = req.files?.path;
    
    if(!avatarLocalPath){
        throw new ApiError(400, "Avatar image is required");
    }

    const avatar = await uploadOnCloudinary(avatarLocalPath);

    if(!avatar.url) {
        throw new ApiError(400, "Failed to upload avatar image");
    }

    await User.findByIdAndUpdate(
        req.user?._id,
        {
            $set: {
                avatar: avatar.url
            }
        },
        {new: true}
    ).select("-password -refreshToken");

    return res
    .status(200)
    .json(
        new ApiResponse(
            200, user, "Avatar updated successfully"
        )
    );
});

const updateCoverImage = asyncHandler(async (req, res) => {
    const coverImageLocalPath = req.files?.path;
    
    if(!coverImageLocalPath){
        throw new ApiError(400, "Cover image is required");
    }

    const coverImage = await uploadOnCloudinary(coverImageLocalPath);

    if(!coverImage.url) {
        throw new ApiError(400, "Failed to upload cover image");
    }

    await User.findByIdAndUpdate(
        req.user?._id,
        {
            $set: {
                coverImage: coverImage.url
            }
        },
        {new: true}
    ).select("-password -refreshToken");

    return res
    .status(200)
    .json(
        new ApiResponse(
            200, user, "Cover image updated successfully"
        )
    );
});

export {registerUser, loginUser, logoutUser, refreshAcessToken, changePassword, getCurrentUser, 
        updateCredentials, updateAvatar ,updateCoverImage};
