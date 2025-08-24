import express from "express"
const router = express.Router()
import {
    register,
    generateOTP,
    verifyOTP,
    signIn,
    logout
} from "../Controllers/authController.js"

router.post('/register', register);
router.post('/generateOTP', generateOTP);
router.post('/verifyOTP', verifyOTP);
router.post('/signIn', signIn);
router.post('/logout', logout);

export default router;



