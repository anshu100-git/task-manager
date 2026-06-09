const express = require("express")
const app = express()
const mongoose = require("mongoose")
const userRoute = require("./routes/user.route")
const taskRoute = require("./routes/task.route")
const errorMiddleware = require("./auth/errorMiddleware")

const bcrypt = require("bcrypt")
require("dotenv").config()

const dns = require("dns")

dns.setServers(['1.1.1.1', '8.8.8.8'])

mongoose.connect(process.env.CONNECTION_STRING).then(async () => {
    console.log("Database connected")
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
