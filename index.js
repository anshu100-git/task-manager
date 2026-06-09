const express = require("express")
const app = express()
const mongoose = require("mongoose")
const userRoute = require("./routes/user.route")
const taskRoute = require("./routes/task.route")
const userModel = require("./Model/user.module")
const errorMiddleware = require("./auth/errorMiddleware")

const bcrypt = require("bcrypt")
require("dotenv").config()

const dns = require("dns")

dns.setServers(['1.1.1.1', '8.8.8.8'])

mongoose.connect(process.env.CONNECTION_STRING).then(async () => {

    console.log("Database connected")
    const admin = await userModel.findOne({
        email: process.env.SUPER_ADMIN_EMAIL
    })
    if (!admin) {
        const hashedpassword = await bcrypt.hash(process.env.SUPER_ADMIN_PASSWORD, 10)
        await userModel.create({
            email: process.env.SUPER_ADMIN_EMAIL,
            password: hashedpassword,
            role: "admin",
            name: "superadmin"
        })
        console.log("super")
    }

}).catch((err) => {
    console.log(err)
})
const port = process.env.PORT
app.use(express.json())
app.use("/users", userRoute)
app.use("/task", taskRoute)
app.use(errorMiddleware)



app.listen(port, () => {
    console.log(`Server is connected on port:${port}`)
})
