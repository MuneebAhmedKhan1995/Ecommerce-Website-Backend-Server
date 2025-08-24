import express from "express"
const router = express.Router()
import {
    add,
    get,
    updated,
    remove,
} from "../Controllers/ProductController.js"

router.post('/', add);
router.get('/', get);
router.put('/:id', updated);
router.delete('/:id', remove);

export default router;