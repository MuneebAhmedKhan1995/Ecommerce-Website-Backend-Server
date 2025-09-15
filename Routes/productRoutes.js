import express from "express"
const router = express.Router()
import {
    add,
    get,
    getProductsByCategory,
    updated,
    remove,
} from "../Controllers/ProductController.js"

router.post('/', add);
router.get('/', get);
router.get('/category/:categoryId', getProductsByCategory);
router.put('/:id', updated);
router.delete('/:id', remove);

export default router;