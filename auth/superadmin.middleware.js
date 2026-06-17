const superAdmin = async (req, res, next) => {
    try {
        const token = req.header("REGISTER_SECRET")
        console.log("Token 1: ", token)
        if (!token || token !== process.env.REGISTER_SECRET) {

            console.log(token)
            console.log(process.env.REGISTER_SECRET)

            return res.status(404).json({
                status: false,
                message: "token not found"
            })
        }
        console.log(token)
        next()
    } catch (err) {
        console.log(err)
        res.status(500).json({
            message: "1 server error",
            error: err.message
        })
    }
}
module.exports = superAdmin