import { Router } from "express";
import { registerUser, loginUser, logoutUser, getUserById, updateUser, deleteUser, googleLogin } from "../controllers/user.controller.js";

const router = Router();

router.post('/register', registerUser);
router.post('/login', loginUser);
router.post('/google-login', googleLogin);
router.post('/logout', logoutUser);
router.get('/getUser', getUserById);
router.put('/updateUser', updateUser);
router.delete('/deleteUser', deleteUser);

export default router;