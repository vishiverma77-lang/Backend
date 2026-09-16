import express from "express";
import { upload } from "../config/cloudinary.js";
import { getSlides, createSlide, updateSlide, deleteSlide } from "../controllers/slideController.js";

const router = express.Router();

router.get("/", getSlides);
router.post("/", upload.single("image"), createSlide);
router.put("/:id", upload.single("image"), updateSlide);
router.delete("/:id", deleteSlide);

export default router;
