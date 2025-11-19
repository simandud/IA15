const express = require('express');
const router = express.Router();
const Category = require('../models/Category');

router.get('/', async (req, res) => {
  try {
    const categories = await Category.find({ status: 'active' }).sort({ 'display.order': 1 });
    res.json({ success: true, data: categories });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Error fetching categories' });
  }
});

router.get('/tree', async (req, res) => {
  try {
    const tree = await Category.getCategoryTree();
    res.json({ success: true, data: tree });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Error fetching category tree' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ success: false, error: 'Category not found' });
    }
    res.json({ success: true, data: category });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Error fetching category' });
  }
});

module.exports = router;
