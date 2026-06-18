const express = require("express");
const router = express.Router();

const auth = require("../auth/auth.middleware");
const isAdmin = require("../auth/isAdmin.middlware");

const {createTask,getAllTasks,getTaskById,updateTask,updateTaskStatus,deleteTask} = require("../Controller/task.controller");

router.post("/create",auth,isAdmin,createTask);

router.get("/read",auth,getAllTasks);

router.get("/read/:id",auth,getTaskById);

router.put("/update/:id",auth,isAdmin,updateTask);

router.patch("/status/:id",auth,updateTaskStatus);

router.delete("/delete/:id",auth,isAdmin,deleteTask);

module.exports = router;