const userModel = require("../Model/user.module")
const ApiError = require("../utilise/ApiError")

const roleMiddleware =
    async (req, res, next) => {
        try {
            const userId = req.params.id
            const userdetail = await userModel.findById(userId)

            // user exist check
            if (!userdetail) {
               throw new ApiError("User not found",404)
            }
            if (req.user.role === "employee" && req.user.id !== userId) {
                throw new ApiError("employee cannot see other employee's data.",403)
            }
            // admin access check for admin
            if (userdetail.role === "admin" && req.user.id !== userId && req.user.id !== userdetail.adminId) {
                 throw new ApiError("Admin cannot access other admin's data",403)
            }

            // admin access check for employee
            if (req.user.role == "admin" && userdetail.role === "employee" && req.user.id !== userdetail.adminId) {
                 throw new ApiError("Admin cannot access other admin's data",403)
            }

            // save user detail
            req.userdetail = userdetail
            next()
        } catch (err) {
                
                next(err)
        }
    }

module.exports = roleMiddleware