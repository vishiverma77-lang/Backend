import Slide from "../models/Slide.js";

let cachedSlides = null;
let lastSlidesFetch = 0;
const SLIDES_CACHE_TTL = 2 * 60 * 1000; // 2 minutes in-memory cache

// Fetch all slides
export const getSlides = async (req, res) => {
  try {
    const now = Date.now();
    if (cachedSlides && now - lastSlidesFetch < SLIDES_CACHE_TTL) {
      return res.status(200).json(cachedSlides);
    }
    const slides = await Slide.find().sort({ order: 1, createdAt: -1 }).lean();
    cachedSlides = slides;
    lastSlidesFetch = now;
    res.status(200).json(slides);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch slides: " + error.message });
  }
};

// Create a new slide
export const createSlide = async (req, res) => {
  try {
    const { title, subtitle, btnText, link, order } = req.body;
    
    if (!req.file) {
      return res.status(400).json({ message: "Slide image is required" });
    }

    const newSlide = new Slide({
      image: req.file.path, // Cloudinary URL path
      title: title || "",
      subtitle: subtitle || "",
      btnText: btnText || "",
      link: link || "",
      order: order ? Number(order) : 0
    });

    await newSlide.save();
    cachedSlides = null; // Clear cache
    res.status(201).json(newSlide);
  } catch (error) {
    res.status(500).json({ message: "Failed to create slide: " + error.message });
  }
};

// Delete an existing slide
export const deleteSlide = async (req, res) => {
  try {
    const { id } = req.params;
    const deletedSlide = await Slide.findByIdAndDelete(id);
    
    if (!deletedSlide) {
      return res.status(404).json({ message: "Slide not found" });
    }

    cachedSlides = null; // Clear cache
    res.status(200).json({ message: "Slide deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Failed to delete slide: " + error.message });
  }
};

// Update an existing slide
export const updateSlide = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, subtitle, btnText, link, order } = req.body;

    const slide = await Slide.findById(id);
    if (!slide) {
      return res.status(404).json({ message: "Slide not found" });
    }

    if (req.file) {
      slide.image = req.file.path; // Cloudinary URL path for new image
    }
    if (title !== undefined) slide.title = title;
    if (subtitle !== undefined) slide.subtitle = subtitle;
    if (btnText !== undefined) slide.btnText = btnText;
    if (link !== undefined) slide.link = link;
    if (order !== undefined) slide.order = Number(order);

    await slide.save();
    cachedSlides = null; // Clear cache
    res.status(200).json(slide);
  } catch (error) {
    res.status(500).json({ message: "Failed to update slide: " + error.message });
  }
};
