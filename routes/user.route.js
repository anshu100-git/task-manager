const express = require("express")
const app = express.Router()
const userModel = require("../Model/user.module")
const bcrypt = require("bcrypt")
const auth = require("../auth/auth.middleware")
const superAdminCreate = require("../auth/superadmin.middleware")
const jwt = require("jsonwebtoken")
const roleMiddleware = require("../auth/role.middleware")


app.post("/create-superadmin", superAdminCreate, async (req, res, next) => {
    const data = req.body;
    data.role = "super_admin"
    const encryptpassword = await bcrypt.hash(data.password, 10)
    data.password = encryptpassword
    const superAdmin = await userModel.create(data)
    console.log(superAdmin)
    res.status(201).json({
        ststus: true,
        message: "Admin created succesfully"
    })
})
// REGISTER USER
app.post("/register", auth, async (req, res, next) => {
    try {
        console.log("this is token data: ", req.user)
        const data = req.body

        if (req.user.role !== "admin") {
            return res.status(403).json({
                message: "You are not authorized"
            })
        }

        if (!data.name || data.name.trim() == "") {
            return res.status(400).json({
                message: "Please enter correct name"
            })
        }

        if (!data.email || data.email.trim() == "") {
            return res.status(400).json({
                message: "Please enter correct email"
            })
        }

        if (!data.password || data.password.trim() == "") {
            return res.status(400).json({
                message: "Please enter correct password"
            })
        }

        // only 3 admins allowed
        if (data.role === "admin") {

            const adminCount =
                await userModel.countDocuments({
                    role: "admin"
                })

            if (adminCount >= 3) {
                return res.status(400).json({
                    message:
                        "Only 3 admins allowed"
                })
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
app.post("/login", async (req, res) => {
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
            return res.status(404).json({
                message: "User not found"
            })
        }

        const same_password = await bcrypt.compare(
            data.password,
            user.password
        )

        if (!same_password) {
            return res.status(400).json({
                message: "Password does not match"
            })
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
        console.log(err)

        res.status(500).json({
            message: "Server error"
        })
    }
})


// READ ALL USERS
app.get("/read", auth, async (req, res) => {
    try {

        if (req.user.role == "employee") {
            return res.status(403).json({
                message: "You are not authorized"
            })
        }

        const user = await userModel.find({
            adminId: req.user.id
        })

        res.status(200).json({
            message: "Reading user",
            user
        })

    } catch (err) {
        console.log(err)

        res.status(500).json({
            message: "Server error"
        })
    }
})


// READ USER BY ID
app.get("/read/:id", auth, async (req, res) => {
    try {
        const userId = req.params.id

        const userdetail = await userModel.findById(userId)

        if (!userdetail) {
            return res.status(404).json({
                message: "User not found"
            })
        }

        if (req.user.role == "employee" && req.user.id !== userId) {
            return res.status(403).json({
                message: "You are not auth to this data",

            })
        }
        if (
            req.user.id !== userdetail.adminId && req.user.id !== userId
        ) {
            return res.status(403).json({
                message: "Admin cannot access other admin's data"
            })
        }
        res.status(200).json({
            message: "reading user by id",
            user: userdetail
        })

    } catch (err) {
        console.log(err)

        res.status(500).json({
            message: "read by id server error"
        })
    }
}
)


// UPDATE USER
app.put("/update/:id", auth, async (req, res) => {
    try {
        const data = req.body
        const userId = req.params.id

        //prteccted feilds
        delete data.adminId
        delete data.adminName

        const userdetail = await userModel.findById(userId)

        if (!userdetail) {
            return res.status(404).json({ message: "User not found" })
        }
        if (req.user.role == "employee" && req.user.id !== userId) {
            return res.status(403).json({
                message: "You are not auth to this data",
            })
        }
        if (
            req.user.id !== userdetail.adminId && req.user.id !== userId
        ) {
            return res.status(403).json({
                message: "Admin cannot access other admin's data"
            })
        }
        // role cannot be changed
        if (data.role && data.role !== userdetail.role) {
            return res.status(403)
                .json({
                    message: "Role cannot be changed"
                })
        }
        if (data.password) {
            const encryptpassword = await bcrypt.hash(data.password, 10)
            data.password = encryptpassword
        }
        const user = await userModel.findByIdAndUpdate(userId, data, { new: true })
        if (!user) {
            return res.status(404).json({
                message: "user not found"
            })
        }
        res.status(200).json({
            message:
                "updated the user successfully",
            user
        })

    } catch (err) {
        console.log(err)

        res.status(500).json({
            message:
                "updated server error",
            err
        })
    }
}
)


// DELETE USER
app.delete("/delete/:id", auth, roleMiddleware, async (req, res) => {
    try {

        const userId = req.params.id
        if (req.user.role == "admin" && req.user.id == userId) {
            return res.status(403).json({
                message: "Admin cannot delete own account"
            })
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
            message:
                "deleted the user successfully",
            user: userResponse
        })

    } catch (err) {
        console.log(err)

        res.status(500).json({
            message:
                "deleted server error"
        })
    }
}
)

module.exports = app