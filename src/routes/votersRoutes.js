const express = require('express');
const router = express.Router();
const {
  createVoter,
  getVoters,
  getVoterById,
  deleteVoter
} = require('../controllers/votersController');

router.post('/', createVoter);
router.get('/', getVoters);
router.get('/:id', getVoterById);
router.delete('/:id', deleteVoter);

module.exports = router;
