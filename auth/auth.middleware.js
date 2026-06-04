const jwt = require("jsonwebtoken") 
const userModel = require("../Model/user.module")

const auth = async (req, res, next) => {
    try {
        const token = req.header("Authorization")

        if (!token) {
            return res.status(404).json({
                status: false,
                message: "token not found"
            })
        }
        console.log(token)

        const verifytoken = jwt.verify(token, process.env.JWT_SECRET)
        // console.log(verifytoken)
        const user = await userModel.findById(verifytoken.id)
        // console.log(user)
        if (!user) {
            return res.status(401)
                .json({
                    message:
                        "Unauthorized user"
                })
        }


        req.user = user

        next()
    }
    catch (err) {
        console.log(err)
        res.status(500).json({
            message: " 1 server error",
            erroe: err.message
        })
    }
}
module.exports = auth