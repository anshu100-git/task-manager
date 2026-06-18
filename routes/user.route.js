const express = require("express");
const router = express.Router();

const auth = require("../auth/auth.middleware");
const isAdmin = require("../auth/isAdmin.middlware");
const roleMiddleware = require("../auth/role.middleware");
const superAdminCreate = require("../auth/superadmin.middleware");

const {createSuperAdmin,registerUser,loginUser,getAllUsers,getUserById,updateUser,deleteUser} = require("../Controller/user.controller");

router.post("/create-superadmin",superAdminCreate,createSuperAdmin);

router.post("/register",auth,isAdmin,registerUser);

router.post("/login",loginUser);

router.get("/read",auth,isAdmin,getAllUsers);

router.get("/read/:id",auth,isAdmin,roleMiddleware,getUserById);

router.put("/update/:id",auth,isAdmin,roleMiddleware,updateUser);

router.delete("/delete/:id",auth,isAdmin,roleMiddleware,deleteUser);

module.exports = router;