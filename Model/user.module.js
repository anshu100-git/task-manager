const mongoose = require("mongoose")
const superAdmin = require("../auth/superadmin.middleware")
const userSchema = new mongoose.Schema({
    name: String,
    role: {
        type: String,
        enum: ["admin", "employee"],
        required: true
    },
    email: {
        type: String,
        required: true,
        unique: true
    },
    password: {
        type: String,
        required: true
    }, 
    createdBy   :{
        type:String
    },
    adminId: {
        type: String
    },
    salary:Number
})
const User = mongoose.model("User", userSchema)
module.exports = User