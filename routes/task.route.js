const express = require("express")
const app = express.Router()
const taskModel = require("../Model/task.module")
const auth = require("../auth/auth.middleware")
const userModel = require("../Model/user.module")

// CREATE TASK
app.post("/create", auth, async (req, res) => {
    try {
        const data = req.body
        // employee not allowed
        if (req.user.role === "employee") {
            return res.status(403).json({ message: "You are not authorized to create task" })
        }

        // validations
        if (!data.heading || data.heading.trim() === "") {
            return res.status(400).json({ message: "Please enter heading" })
        }

        if (!data.description || data.description.trim() === "") {
            return res.status(400).json({
                message: "Please enter description"
            })
        }

        if (!data.notes || data.notes.trim() === ""
        ) {
            return res.status(400).json({
                message: "Please enter notes"
            })
        }

        if (!data.dueDate) {
            return res.status(400).json({ message: "Please enter due date" })
        }

        if (!data.assignTo) {
            return res.status(400).json({ message: "Please assign user" })
        }

        // user exist check
        const assignedUser = await userModel.findById(data.assignTo)

        if (!assignedUser) {
            return res.status(404).json({ message: "User not found" })
        }

        // admin can assign only employee
        if (req.user.role === "admin" && assignedUser.role !== "employee") {
            return res.status(403).json({ message: "Admin can only assign task to employee" })
        }

        // only own employee
        if (
            assignedUser.adminId != req.user.id
        ) {
            return res.status(403).json({ message: "You can assign task only to your employees" })
        }

        // active task check
        const userTasks = await taskModel.find({ assignTo: assignedUser._id })

        const activeTask = userTasks.find(task => task.Status === "assigned" || task.Status === "inprogress")

        if (activeTask) { return res.status(400).json({ message: "User already has an active task" }) }

        // create task
        const task = await taskModel.create({
            heading: data.heading,
            description: data.description,
            notes: data.notes,
            assignTo: assignedUser._id,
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
        console.log(err)
        return res.status(500).json({ message: "Server error" })
    }
})

// READ ALL TASKS
app.get("/read", auth, async (req, res) => {
    try {
        let task = []
        if (
            req.user.role === "admin") {
            task = await taskModel.find({ createdBy: req.user.id })
        }
        else if (req.user.role === "employee") {
            task = await taskModel.find({ assignTo: req.user.id })
        }

        res.status(200).json({
            message: "Reading all task",
            task
        })

    } catch (err) {
        console.log(err)
        res.status(500).json({ message: "Server error" })
    }
})

// READ TASK BY ID
app.get("/read/:id", auth, async (req, res) => {
    try {
        const taskId = req.params.id
        const task = await taskModel.findById(taskId)

        if (!task) {
            return res.status(404).json({ message: "Task not found" })
        }

        // employee can only see own task
        if (req.user.role === "employee" && task.assignTo !== req.user.id) {
            return res.status(403).json({ message: "You are not authorized to see this task" })
        }

        // admin can only see own created task
        if (req.user.role === "admin" && task.createdBy !== req.user.id
        ) { return res.status(403).json({ message: "You are not authorized to see this task" }) }

        res.status(200).json({ message: "reading task by id", task })

    } catch (err) {
        console.log(err)
        res.status(500).json({ message: "Server error" })
    }
}
)

// UPDATE TASK
app.put("/update/:id", auth, async (req, res) => {
    try {
        if (req.user.role !== "admin") {
            return res.status(403).json({ message: "Only admin can update task" })
        }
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
            return res.status(404).json({ message: "Task not found and other admin's data" })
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
        console.log(err)
        return res.status(500).json({ message: "Server error" })
    }
}
)

// UPDATE STATUS
app.patch("/status/:id", auth, async (req, res) => {
    try {
        const data = req.body
        // only employee
        if (req.user.role !== "employee") {
            return res.status(403).json({ message: "Only employee can update task status" })
        }
        const validStatus =
            [
                "inprogress",
                "completed"
            ]
        if (!data.Status) {
            return res.status(400).json({ message: "Please enter status" })
        }

        if (!validStatus.includes(data.Status)) {
            return res.status(400).json({ message: "Invalid status" })
        }

        const task = await taskModel.findOne(
            {
                _id: req.params.id,
                assignTo: req.user.id
            }
        )

        if (!task) {
            return res.status(404).json({ message: "Task not found" })
        }

        const currentDate = new Date()
        if (data.Status === "completed" && currentDate > task.dueDate) {
            return res.status(400).json({ message: "Due date has passed. Task cannot be marked completed." })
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
        console.log("Hello")
        console.log(err)
        return res.status(500).json({
            message: "Server error"
        })
    }
}
)

// DELETE TASK
app.delete("/delete/:id", auth, async (req, res) => {
    try {
        if (req.user.role == "employee") {
            return res.status(403).json({ message: "Only admin can delete task" })
        }

        const task = await taskModel.findOneAndDelete(
            {
                _id: req.params.id,
                createdBy: req.user.id
            }
        )
        if (!task) {
            return res.status(404).json({ message: "Task not found" })
        }
        return res.status(200).json({
            message: "Task deleted successfully",
            task
        })

    } catch (err) {
        console.log(err)
        return res.status(500).json({ message: "Server error" }
        )
    }
}
)
module.exports = app