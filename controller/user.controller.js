const userModel = require("../Model/user.module");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const ApiError = require("../utilise/ApiError");

// CREATE ADMIN
const createSuperAdmin = async (req, res, next) => {
    try {
        const data = req.body;

        data.role = "admin";

        const encryptpassword = await bcrypt.hash(data.password, 10);
        data.password = encryptpassword;

        const superAdmin = await userModel.create(data);

        res.status(201).json({
            status: true,
            message: "Admin created successfully",
            data: superAdmin
        });

    } catch (err) {
        next(err);
    }
};

// REGISTER USER
const registerUser = async (req, res, next) => {
    try {
        const data = req.body;

        if (req.user.role !== "admin") {
            throw new ApiError("You are not authorized", 403);
        }

        if (!data.name?.trim()) {
            throw new ApiError("Please enter correct name", 400);
        }

        if (!data.email?.trim()) {
            throw new ApiError("Please enter correct email", 400);
        }

        if (!data.password?.trim()) {
            throw new ApiError("Please enter correct password", 400);
        }

        if (data.role === "admin") {
            const adminCount = await userModel.countDocuments({
                role: "admin"
            });

            if (adminCount >= 3) {
                throw new ApiError("Only 3 admins allowed", 400);
            }
        }

        data.adminId = req.user.id;
        data.createdBy = req.user.name;

        const encryptpassword = await bcrypt.hash(data.password, 10);
        data.password = encryptpassword;

        const user = await userModel.create(data);

        res.status(201).json({
            message: "Created user successfully",
            user
        });

    } catch (err) {
        next(err);
    }
};

// LOGIN USER
const loginUser = async (req, res, next) => {
    try {
        const data = req.body;

        if (!data.email || !data.password) {
            throw new ApiError("Please enter email and password", 400);
        }

        const user = await userModel.findOne({
            email: data.email
        });

        if (!user) {
            throw new ApiError("User not found", 404);
        }

        const samePassword = await bcrypt.compare(
            data.password,
            user.password
        );

        if (!samePassword) {
            throw new ApiError("Password does not match", 401);
        }

        const token = jwt.sign(
            {
                id: user.id,
                name: user.name,
                role: user.role
            },process.env.JWT_SECRET,{ expiresIn: "7d" }
        );

        const userResponse = {
            id: user.id,
            name: user.name,
            role: user.role,
            email: user.email,
            createdBy: user.createdBy,
            adminId: user.adminId
        };

        res.status(200).json({
            message: "Login successful",
            user: userResponse,
            token
        });

    } catch (err) {
        next(err);
    }
};

// READ ALL USERS
const getAllUsers = async (req, res, next) => {
    try {
        const limit = Number(req.query.limit) || 10;
        const page = Number(req.query.page) || 1;
          const name = req.query.name || ""
        const skip = limit * (page - 1);
        const filter = {}
        filter.adminId = req.user.id
        filter.role ="employee"
        filter.name= {
            $regex: name,
            $options:"i"
        }
        console.log(filter)
        const sort = req.query.sort
        const users = await userModel.find(filter).skip(skip).limit(limit).sort(sort);

        res.status(200).json({
            message: "Reading users",
            users
        });

    } catch (err) {
        next(err);
    }
};

// READ USER BY ID
const getUserById = async (req, res, next) => {
    try {

        const user = await userModel.findOne({
            _id: req.params.id,
            adminId: req.user.id
        });

        if (!user) {
            throw new ApiError("User not found", 404);
        }

        res.status(200).json({
            message: "Reading user by id",
            user
        });

    } catch (err) {
        next(err);
    }
};

// UPDATE USER
const updateUser = async (req, res, next) => {
    try {

        const data = req.body;
        const userId = req.params.id;

        delete data.adminId;
        delete data.createdBy;

        const existingUser = await userModel.findById(userId);

        if (!existingUser) {
            throw new ApiError("User not found", 404);
        }

        if (data.role && data.role !== existingUser.role) {
            throw new ApiError("Role cannot be changed", 403);
        }

        if (data.password) {
            data.password = await bcrypt.hash(data.password, 10);
        }

        const user = await userModel.findByIdAndUpdate(userId,data,{ new: true });

        res.status(200).json({
            message: "Updated user successfully",
            user
        });

    } catch (err) {
        next(err);
    }
};

// DELETE USER
const deleteUser = async (req, res, next) => {
    try {

        const userId = req.params.id;

        if (req.user.id === userId) {
            throw new ApiError("Admin cannot delete own account",403);
        }

        await userModel.updateMany(
            { adminId: userId },
            {
                adminId: req.user.id,
                createdBy: req.user.name
            }
        );

        const deletedUser = await userModel.findByIdAndDelete(userId);

        if (!deletedUser) {
            throw new ApiError("User not found", 404);
        }

        res.status(200).json({
            message: "Deleted user successfully",
            user: {
                id: deletedUser.id,
                name: deletedUser.name,
                role: deletedUser.role,
                email: deletedUser.email
            }
        });

    } catch (err) {
        next(err);
    }
};

module.exports = { createSuperAdmin, registerUser, loginUser, getAllUsers, getUserById, updateUser, deleteUser };