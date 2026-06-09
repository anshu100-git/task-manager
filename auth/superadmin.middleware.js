const superAdmin  =  async (req,resizeBy,next)=>{
    try{
        const token = req.header("REGISTRER_SECRET")
        if(!token || token !== process.env.REGISTRER_SECRET)
            return res.status(404).json({
        status:false,
        message:"token not found"
        })
        console.log(token)
        next()
    }catch(err){
        console.log(err)
        res.status(500).json({
            message:"1 server error",
            error:err.message
        })
    }
}
module.exports = superAdmin