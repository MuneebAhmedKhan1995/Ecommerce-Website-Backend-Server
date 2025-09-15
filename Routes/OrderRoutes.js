import express from "express"
const router = express.Router()
import {
    add,
    getUserOrders,
    getAllOrders,
    updateOrderStatus,
    updateDeliveryStatus
} from "../Controllers/OrderController.js" // Added .js extension

router.post('/add', add);
router.get('/user', getUserOrders); // Changed to query parameter
router.get('/admin/all', getAllOrders);
router.put('/status/:orderId', updateOrderStatus); // Fixed parameter name
router.put('/delivery/:orderId', updateDeliveryStatus); // Fixed parameter name

export default router;