
import {asyncHandler} from '../utils/asyncHandler.js';
import {ApiError} from '../utils/ApiError.js';
import {User} from '../models/user.model.js';
import {uploadOnCloudinary} from '../utils/cloudinary.js';
import {ApiResponse} from '../utils/ApiResponse.js';
import fs from 'fs';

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


export {registerUser}
