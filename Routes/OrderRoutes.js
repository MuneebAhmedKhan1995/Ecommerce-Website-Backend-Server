import express from "express"
const router = express.Router()
import {
    add,
} from "../Controllers/OrderController"

router.post('/order', add);

export default router;