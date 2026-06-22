const ApiError = require("../utilise/ApiError");

const isAdmin =
    async (req, res, next) => {
        try {
            // employee not allowed
            if (!["admin", "super_admin"].includes(req.user.role)) {
                throw new ApiError("You are not authorized", 403)
            }
            next()
        } catch (err) {
            next(err)
        }
    }

module.exports = isAdmin