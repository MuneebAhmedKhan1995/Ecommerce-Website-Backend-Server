import express from "express"
const router = express.Router()
import {
    add,
    get,
    upadated,
    remove
} from "../Controllers/CatagoryController.js"

router.post('/', add);
router.get('/', get);
router.put('/:id', upadated);
router.delete('/:id', remove);

export default router;