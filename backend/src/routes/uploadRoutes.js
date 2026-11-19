const express = require('express');
const router = express.Router();
const upload = require('../middleware/uploadMiddleware');
const { authenticateAdmin } = require('../middleware/authMiddleware');

router.post('/single', authenticateAdmin, upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'No file uploaded.' });
  }

  const fileUrl = `/uploads/${req.file.filename}`;
  res.json({
    success: true,
    message: 'File uploaded successfully.',
    url: fileUrl,
    filename: req.file.filename,
    mimetype: req.file.mimetype,
    size: req.file.size
  });
});

router.post('/multiple', authenticateAdmin, upload.array('files', 10), (req, res) => {
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ success: false, message: 'No files uploaded.' });
  }

  const files = req.files.map(f => ({
    url: `/uploads/${f.filename}`,
    filename: f.filename,
    mimetype: f.mimetype,
    size: f.size
  }));

  res.json({
    success: true,
    message: `${files.length} files uploaded successfully.`,
    files
  });
});

module.exports = router;
