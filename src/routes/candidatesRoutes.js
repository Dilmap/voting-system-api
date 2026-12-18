const express = require('express');
const router = express.Router();
const {
  createCandidate,
  getCandidates,
  getCandidateById,
  deleteCandidate
} = require('../controllers/candidatesController');

router.post('/', createCandidate);
router.get('/', getCandidates);
router.get('/:id', getCandidateById);
router.delete('/:id', deleteCandidate);

module.exports = router;
