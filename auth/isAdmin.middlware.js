const userModel = require("../Model/user.module")

const isAdmin =
    async (req, res, next) => {
        try {
            // employee not allowed
            if (!["admin", "super_admin"].includes(req.user.role)) {
        return res.status(403).json({
            message: "You are not authorized"
        });
    }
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

module.exports = isAdmin