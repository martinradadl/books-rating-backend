import express from "express";
import * as reviewController from "../controllers/review";

const router = express.Router();

router.post("/", reviewController.add);
router.get("/:id", reviewController.getById);

export default router;
