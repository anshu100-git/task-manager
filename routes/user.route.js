const express = require("express")
const app = express.Router()
const userModel = require("../Model/user.module")
const bcrypt = require("bcrypt")
const auth = require("../auth/auth.middleware")
const superAdminCreate = require("../auth/superadmin.middleware")
const jwt = require("jsonwebtoken")
const roleMiddleware = require("../auth/role.middleware")
const isAdmin = require("../auth/isAdmin.middlware")
const ApiError = require("../utilise/ApiError")


app.post("/create-superadmin", superAdminCreate, async (req, res, next) => {
    try {
        const data = req.body;
        data.role = "admin"
        console.log(data)
        const encryptpassword = await bcrypt.hash(data.password, 10)
        data.password = encryptpassword
        const superAdmin = await userModel.create(data)
        console.log(superAdmin)
        res.status(201).json({
            ststus: true,
            message: "Admin created succesfully",
            data
        })
    } catch (err) {
        next(err);
    }
})
// REGISTER USER
app.post("/register", auth, isAdmin, async (req, res, next) => {
    try {

        const data = req.body

        if (req.user.role !== "admin") {
            throw new ApiError("You are not authorized", 403)
        }

        if (!data.name || data.name.trim() == "") {
            throw new ApiError("Please enter correct name", 400)
        }

        if (!data.email || data.email.trim() == "") {
            throw new ApiError("Please enter correct email", 400)
        }

        if (!data.password || data.password.trim() == "") {
            throw new ApiError("Please enter correct password", 400)

        }

        // only 3 admins allowed
        if (data.role === "admin") {

            const adminCount =
                await userModel.countDocuments({
                    role: "admin"
                })

            if (adminCount >= 3) {
                throw new ApiError("Only 3 admins allowed", 400)

            }
        }
        data.adminId = req.user.id
        data.createdBy = req.user.name

        const encryptpassword =
            await bcrypt.hash(data.password, 10)

        data.password = encryptpassword

        const user = await userModel.create(data)

        res.status(201).json({
            message: "created user successfully",
            user
        })

    } catch (err) {

        next(err)
    }
})

// LOGIN USER
app.post("/login", async (req, res, next) => {
    try {

        const data = req.body

        if (!data.email || !data.password) {
            return res.status(400).json({
                message: "Please enter your requirements"
            })
        }

        const user = await userModel.findOne({
            email: data.email
        })

        if (!user) {
            throw new ApiError("User not found", 404)
        }

        const same_password = await bcrypt.compare(
            data.password,
            user.password
        )

        if (!same_password) {
            throw new ApiError("Password does not match", 401)
        }

        const token = jwt.sign(
            {
                id: user.id,
                name: user.name,
                role: user.role
            },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
        )

        const userResponse = {
            id: user.id,
            name: user.name,
            role: user.role,
            email: user.email,
            createdBy: user.createdBy,
            adminId: user.adminId
        }

        res.status(200).json({
            message: "Login successful",
            user: userResponse,
            token
        })

    } catch (err) {
        next(err)
    }
})


// READ ALL USERS
app.get("/read", auth, isAdmin, async (req, res, next) => {
    try {
        const Limit = req.query.limit || 10
        const Page = req.query.page || 1
        const Skip = Limit * (Page - 1)
        const user = await userModel.find({
            adminId: req.user.id
        }).skip(Skip).limit(Limit)

        res.status(200).json({
            message: "Reading user",
            user
        })

    } catch (err) {
        next(err)
    }
})

// READ USER BY ID
app.get("/read/:id", auth, isAdmin, roleMiddleware, async (req, res, next) => {
    try {

        const user = await userModel.find({
            _id: req.params.id,
            adminId: req.user.id
        })
        if (!user) {
            throw new ApiError("User not found", 404)
        }

        res.status(200).json({
            message: "reading user by id",
            user
        })

    } catch (err) {
        next(err)
    }
}
)

// UPDATE USER
app.put("/update/:id", auth, isAdmin, roleMiddleware, async (req, res, next) => {
    try {
        const data = req.body
        const userId = req.params.id

        //protected feilds
        delete data.adminId
        delete data.adminName

        // role cannot be changed
        if (data.role && data.role !== userId.role) {
            throw new ApiError("Role can not be changed", 403)
        }
        if (data.password) {
            const encryptpassword = await bcrypt.hash(data.password, 10)
            data.password = encryptpassword
        }
        const user = await userModel.findByIdAndUpdate(userId, data, { new: true })
        if (!user) {
            throw new ApiError("User not found", 404)
        }

        res.status(200).json({
            message: "updated the user successfully",
            user
        })

    } catch (err) {
        next(err)
    }
}
)

// DELETE USER
app.delete("/delete/:id", auth, isAdmin, roleMiddleware, async (req, res) => {
    try {

        const userId = req.params.id
        if (req.user.id == userId) {
            throw new ApiError("Admin cannot delete own account", 403)
        }
        await userModel.updateMany(
            { adminId: userId },
            {
                adminId: req.user.id,
                createdBy: req.user.name
            }
        )
        const deletedUser =
            await userModel.findByIdAndDelete(
                userId
            )
        const userResponse = {
            id: deletedUser.id,
            name: deletedUser.name,
            role: deletedUser.role,
            email: deletedUser.email,
            createdBy: deletedUser.createdBy,
            adminId: deletedUser.adminId
        }
        res.status(200).json({
            message: "deleted the user successfully",
            user: userResponse
        })

    } catch (err) {
        next(err)
    }
}
)

module.exports = app