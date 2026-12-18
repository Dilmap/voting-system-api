const express = require('express');
const router = express.Router();
const {
  createVote,
  getVotes,
  getStatistics
} = require('../controllers/votesController');

router.post('/', createVote);
router.get('/', getVotes);
router.get('/statistics', getStatistics);

module.exports = router;
