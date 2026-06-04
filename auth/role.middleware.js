const userModel = require("../Model/user.module")

const roleMiddleware =
    async (req, res, next) => {
        try {
            const userId = req.params.id
            const userdetail = await userModel.findById(userId)

            // user exist check
            if (!userdetail) {
                return res
                    .status(404)
                    .json({
                        message: "User not found"
                    })
            }

            // employee not allowed
            if (
                req.user.role === "employee") {
                return res
                    .status(403)
                    .json({
                        message: "You are not authorized."
                    })
            }

            // admin access check for admin
            if (userdetail.role === "admin" && req.user.id !== userId && req.user.id !== userdetail.adminId) {
                return res
                    .status(403)
                    .json({
                        message: "Admin cannot access other admin's data"
                    })
            }

            // admin access check for employee
            if ( userdetail.role === "employee" && req.user.id !== userdetail.adminId) {
                return res
                    .status(403)
                    .json({
                        message: "Admin cannot access other admin's employee"
                    })
            }

            // save user detail
            req.userdetail = userdetail
            next()
        } catch (err) {
            console.log(err)
            return res
                .status(500)
                .json({
                    message: "roleMiddleware server error"
                })
        }
    }

module.exports = roleMiddleware