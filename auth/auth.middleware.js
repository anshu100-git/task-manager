const jwt = require("jsonwebtoken") 
const userModel = require("../Model/user.module")
const ApiError = require("../utilise/ApiError")

const auth = async (req, res, next) => {
    try {
        const token = req.header("Authorization")
        if (!token) {throw new ApiError("Token not found",404)}
        const verifytoken = jwt.verify(token, process.env.JWT_SECRET)
        const user = await userModel.findById(verifytoken.id)
        if (!user) { throw new ApiError( "Unauthorized user",401)}
        req.user = user
        next()
    }
    catch (err) {
       next(err)
    }
}
module.exports = auth