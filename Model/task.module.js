const mongoose = require("mongoose")

const taskSchema = new mongoose.Schema(
    {
        heading: {
            type: String,
            required: true
        },

        description: {
            type: String,
            required: true
        },

        notes: {
            type: String,
            required: true
        },

        Status: {
            type: String,
            enum: [
                "assigned",
                "inprogress",
                "completed"
            ]
        },

        dueDate: {
            type: Date,
            required: true
        },

        assignTo: {
            type: mongoose.Types.ObjectId,
            ref: "User",
            required: true
        },

        createdBy: {
            type: mongoose.Types.ObjectId,
            ref: "User"
        },

        assignName: {
            type: String
        }
    },
    {
        timestamps: true
    }
)
const Task = mongoose.model("Task", taskSchema
)

module.exports = Task