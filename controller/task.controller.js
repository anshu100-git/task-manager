const taskModel = require("../Model/task.module");
const userModel = require("../Model/user.module");
const ApiError = require("../utilise/ApiError");

// CREATE TASK
const createTask = async (req, res, next) => {
    try {
        const data = req.body;

        if (!data.heading?.trim()) {
            throw new ApiError("Please enter heading", 400);
        }

        if (!data.description?.trim()) {
            throw new ApiError("Please enter description", 400);
        }

        if (!data.notes?.trim()) {
            throw new ApiError("Please enter notes", 400);
        }

        if (!data.dueDate) {
            throw new ApiError("Please enter due date", 400);
        }

        if (!data.assignTo) {
            throw new ApiError("Please assign user", 400);
        }

        const assignedUser = await userModel.findById(data.assignTo);

        if (!assignedUser) {
            throw new ApiError("User not found", 404);
        }

        if (
            req.user.role === "admin" &&
            assignedUser.role !== "employee"
        ) {
            throw new ApiError(
                "Admin can only assign task to employee",
                403
            );
        }

        if (assignedUser.adminId != req.user.id) {
            throw new ApiError(
                "You can assign task only to your employees",
                403
            );
        }

        // Active Task Check
        const activeTask = await taskModel.findOne({
            assignTo: assignedUser._id,
            Status: { $in: ["assigned", "inprogress"] }
        });

        if (activeTask) {
            throw new ApiError(
                "User already has an active task",
                403
            );
        }

        const task = await taskModel.create({
            heading: data.heading,
            description: data.description,
            notes: data.notes,
            assignTo: assignedUser._id,
            assignName: assignedUser.name,
            createdBy: req.user.id,
            dueDate: data.dueDate,
            Status: "assigned"
        });

        res.status(201).json({
            message: "Task created successfully",
            task
        });

    } catch (err) {
        next(err);
    }
};

// READ ALL TASKS
const getAllTasks = async (req, res, next) => {
    try {
        const heading = req.query.heading || "";
        const limit = Number(req.query.limit) || 5;
        const page = Number(req.query.page) || 1;

        const skip = limit * (page - 1);

        let tasks = [];

        if (req.user.role === "admin") {
            tasks = await taskModel.find({
                createdBy: req.user.id,
                heading: {
                    $regex: heading,
                    $options: "i"
                }
            })
                .skip(skip)
                .limit(limit);
        }

        if (req.user.role === "employee") {
            tasks = await taskModel.find({
                assignTo: req.user.id
            });
        }

        res.status(200).json({
            message: "Reading all tasks",
            tasks
        });

    } catch (err) {
        next(err);
    }
};

// READ TASK BY ID
const getTaskById = async (req, res, next) => {
    try {
        const task = await taskModel.findById(req.params.id);

        if (!task) {
            throw new ApiError("Task not found", 404);
        }

        if (
            req.user.role === "employee" &&
            task.assignTo.toString() !== req.user.id
        ) {
            throw new ApiError(
                "You are not authorized",
                403
            );
        }

        if (
            req.user.role === "admin" &&
            task.createdBy.toString() !== req.user.id
        ) {
            throw new ApiError(
                "You are not authorized",
                403
            );
        }

        res.status(200).json({
            message: "Reading task by id",
            task
        });

    } catch (err) {
        next(err);
    }
};

// UPDATE TASK
const updateTask = async (req, res, next) => {
    try {
        const data = req.body;

        delete data.createdBy;
        delete data.assignTo;
        delete data.assignName;

        const task = await taskModel.findOne({
            _id: req.params.id,
            createdBy: req.user.id
        });

        if (!task) {
            throw new ApiError(
                "Task not found",
                404
            );
        }

        const updatedTask =
            await taskModel.findByIdAndUpdate(
                req.params.id,
                data,
                { new: true }
            );

        res.status(200).json({
            message: "Task updated successfully",
            task: updatedTask
        });

    } catch (err) {
        next(err);
    }
};

// UPDATE STATUS
const updateTaskStatus = async (req, res, next) => {
    try {
        const { Status } = req.body;

        if (req.user.role !== "employee") {
            throw new ApiError(
                "Only employee can update task status",
                403
            );
        }

        const validStatus = [
            "inprogress",
            "completed"
        ];

        if (!Status) {
            throw new ApiError(
                "Please enter status",
                400
            );
        }

        if (!validStatus.includes(Status)) {
            throw new ApiError(
                "Invalid status",
                400
            );
        }

        const task = await taskModel.findOne({
            _id: req.params.id,
            assignTo: req.user.id
        });

        if (!task) {
            throw new ApiError(
                "Task not found",
                404
            );
        }

        if (
            Status === "completed" &&
            new Date() > task.dueDate
        ) {
            throw new ApiError(
                "Due date has passed. Task cannot be marked completed.",
                400
            );
        }

        const updatedTask =
            await taskModel.findByIdAndUpdate(
                req.params.id,
                { Status },
                { new: true }
            );

        res.status(200).json({
            message:
                "Task status updated successfully",
            task: updatedTask
        });

    } catch (err) {
        next(err);
    }
};

// DELETE TASK
const deleteTask = async (req, res, next) => {
    try {
        const task =
            await taskModel.findOneAndDelete({
                _id: req.params.id,
                createdBy: req.user.id
            });

        if (!task) {
            throw new ApiError(
                "Task not found",
                404
            );
        }

        res.status(200).json({
            message: "Task deleted successfully",
            task
        });

    } catch (err) {
        next(err);
    }
};

module.exports = {
    createTask,
    getAllTasks,
    getTaskById,
    updateTask,
    updateTaskStatus,
    deleteTask
};