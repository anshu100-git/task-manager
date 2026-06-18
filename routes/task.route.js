const express = require("express")
const app = express.Router()
const taskModel = require("../Model/task.module")
const auth = require("../auth/auth.middleware")
const userModel = require("../Model/user.module")
const isAdmin = require("../auth/isAdmin.middlware")
const ApiError = require("../utilise/ApiError")
const { title } = require("node:process")

// CREATE TASK
app.post("/create", auth, isAdmin, async (req, res, next) => {
    try {
        const data = req.body
        // validations
        if (!data.heading || data.heading.trim() === "") {
            throw new ApiError("Please enter heading", 400)
        }

        if (!data.description || data.description.trim() === "") {
            throw new ApiError("Please enter description", 400)
        }

        if (!data.notes || data.notes.trim() === ""
        ) {
            throw new ApiError("Please enter notes", 400)
        }

        if (!data.dueDate) {
            throw new ApiError("Please enter due date", 400)
        }

        if (!data.assignTo) {
            throw new ApiError("Please assign user", 400)
        }

        // user exist check
        const assignedUser = await userModel.findById(data.assignTo)

        if (!assignedUser) {
            throw new ApiError("User not found", 404)

        }

        // admin can assign only employee
        if (req.user.role === "admin" && assignedUser.role !== "employee") {
            throw new ApiError("Admin can only assign task to employee", 403)
        }

        // // only own employee
        if ( assignedUser.adminId != req.user.id) {
            throw new ApiError("You can assign task only to your employees", 403)
        }

        // active task check
        const userTasks = await taskModel.find({ assignTo: assignedUser })
        
        const activeTask = userTasks.find(task => task.Status === "assigned" || task.Status === "inprogress")

        if (userTasks) {
            throw new ApiError("User already has an active task", 403)
        }

        // create task
        const task = await taskModel.create({
            heading: data.heading,
            description: data.description,
            notes: data.notes,
            assignTo: data.assignTo,
            assignName: assignedUser.name,
            createdBy: req.user.id,
            dueDate: data.dueDate,
            Status: "assigned"
        })

        return res.status(201).json({
            message: "Task created successfully",
            task
        })

    } catch (err) {
        next(err)
    }
})

// READ ALL TASKS
app.get("/read", auth, async (req, res, next) => {
    try {
        const Heading = req.query.heading || ""
        const Limit = req.query.limit || 5
        const Page = req.query.page || 1
        const Skip = Limit * (Page - 1)
        console.log("this jfjjf", Heading)
        let task = []
        if (
            req.user.role === "admin") {
            task = await taskModel.find({
                createdBy: req.user.id,
                $or: [
                    {

                        heading: { $regex: Heading, $options: "i" }
                    }
                ]
            }).skip(Skip).limit(Limit)
        }
        else if (req.user.role === "employee") {
            task = await taskModel.find({ assignTo: req.user.id })
        }

        res.status(200).json({
            message: "Reading all task",
            task
        })

    } catch (err) {
            next(err)
    }
})

// READ TASK BY ID
app.get("/read/:id", auth, async (req, res, next) => {
    try {
        const taskId = req.params.id
        const task = await taskModel.findById(taskId)

        if (!task) {
            throw new ApiError("Task not found", 404)
        }

        // employee can only see own task
        if (req.user.role === "employee" && task.assignTo !== req.user.id) {

            throw new ApiError("You are not authorized to see this task", 403)

        }

        // admin can only see own created task
        if (req.user.role === "admin" && task.createdBy !== req.user.id
        ) {
            throw new ApiError("You are not authorized to see this task", 403)
        }

        res.status(200).json({ message: "reading task by id", task })

    } catch (err) {
        next(err)
    }
}
)

// UPDATE TASK
app.put("/update/:id", auth, isAdmin, async (req, res, next) => {
    try {
        const data = req.body
        const taskId = req.params.id

        // protected fields
        delete data.createdBy
        delete data.assignTo
        delete data.assignName

        const task = await taskModel.findOne(
            { _id: taskId, createdBy: req.user.id }
        )

        if (!task) {
            throw new ApiError("Task not found and other admin's data", 404)
        }

        const updatedTask = await taskModel.findByIdAndUpdate(
            taskId,
            data,
            { new: true }
        )

        return res.status(200).json({
            message: "Task updated successfully",
            task: updatedTask
        })

    } catch (err) {
        next(err)
    }
}
)

// UPDATE STATUS
app.patch("/status/:id", auth, async (req, res, next) => {
    try {
        const data = req.body
        // only employee
        if (req.user.role !== "employee") {

            throw new ApiError("Only employee can update task status", 403)

        }
        const validStatus =
            [
                "inprogress",
                "completed"
            ]
        if (!data.Status) {

            throw new ApiError("Please enter status", 400)

        }

        if (!validStatus.includes(data.Status)) {

            throw new ApiError("Invalid status", 400)
        }

        const task = await taskModel.findOne(
            {
                _id: req.params.id,
                assignTo: req.user.id
            }
        )

        if (!task) {

            throw new ApiError("Task not found", 404)
        }

        const currentDate = new Date()
        if (data.Status === "completed" && currentDate > task.dueDate) {

            throw new ApiError("Due date has passed. Task cannot be marked completed.", 400)
        }

        const updatedTask =
            await taskModel.findByIdAndUpdate(
                req.params.id,
                { Status: data.Status },
                { new: true }
            )

        return res.status(200).json({
            message: "Task status updated successfully",
            task: updatedTask
        })

    } catch (err) {
        next(err)
    }
}
)

// DELETE TASK
app.delete("/delete/:id", auth, isAdmin, async (req, res, next) => {
    try {
        const task = await taskModel.findOneAndDelete(
            {
                _id: req.params.id,
                createdBy: req.user.id
            }
        )
        if (!task) {

            throw new ApiError("Task not found", 404)

        }
        return res.status(200).json({
            message: "Task deleted successfully",
            task
        })

    } catch (err) {
        next(err)
    }
}
)
module.exports = app