const ApiError = require("../utilise/ApiError")

const superAdmin = async (req, res, next) => {
    try {
        const token = req.header("REGISTER_SECRET")
        
        if (!token || token !== process.env.REGISTER_SECRET) {

            console.log(token)
            console.log(process.env.REGISTER_SECRET)
            throw new ApiError("throw not found")
        }
       
        next()
    } catch (err) {
       next(err)
    }
}
module.exports = superAdmin