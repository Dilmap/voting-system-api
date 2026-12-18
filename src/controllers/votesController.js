const pool = require('../config/db');

// POST /votes - Emitir un voto (con transacción para integridad de datos)
const createVote = async (req, res) => {
  const connection = await pool.getConnection();
  try {
    const { voter_id, candidate_id } = req.body;

    if (!voter_id || !candidate_id) {
      return res.status(400).json({
        error: 'Los campos voter_id y candidate_id son obligatorios.'
      });
    }

    await connection.beginTransaction();

    // 1. Verificar que el votante exista y bloquear fila para evitar votos concurrentes
    const [voters] = await connection.query(
      'SELECT id, name, has_voted FROM voters WHERE id = ? FOR UPDATE',
      [voter_id]
    );
    if (voters.length === 0) {
      await connection.rollback();
      return res.status(404).json({ error: 'El votante no existe.' });
    }
    if (voters[0].has_voted) {
      await connection.rollback();
      return res.status(409).json({ error: 'El votante ya ha emitido su voto.' });
    }

    // 2. Verificar que el candidato exista
    const [candidates] = await connection.query(
      'SELECT id, name FROM candidates WHERE id = ? FOR UPDATE',
      [candidate_id]
    );
    if (candidates.length === 0) {
      await connection.rollback();
      return res.status(404).json({ error: 'El candidato seleccionado no es válido.' });
    }

    // 3. Registrar el voto
    const [result] = await connection.query(
      'INSERT INTO votes (voter_id, candidate_id) VALUES (?, ?)',
      [voter_id, candidate_id]
    );

    // 4. Marcar al votante como que ya votó
    await connection.query(
      'UPDATE voters SET has_voted = TRUE WHERE id = ?',
      [voter_id]
    );

    // 5. Incrementar el conteo de votos del candidato
    await connection.query(
      'UPDATE candidates SET votes = votes + 1 WHERE id = ?',
      [candidate_id]
    );

    await connection.commit();

    res.status(201).json({
      id: result.insertId,
      voter_id: Number(voter_id),
      candidate_id: Number(candidate_id),
      message: 'Voto registrado exitosamente.'
    });
  } catch (error) {
    await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'El votante ya ha emitido su voto.' });
    }
    console.error('Error en createVote:', error);
    res.status(500).json({ error: 'Error interno del servidor.' });
  } finally {
    connection.release();
  }
};

// GET /votes - Obtener todos los votos emitidos
const getVotes = async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT 
        v.id,
        v.voter_id,
        vt.name AS voter_name,
        v.candidate_id,
        c.name AS candidate_name,
        v.created_at
      FROM votes v
      INNER JOIN voters vt ON v.voter_id = vt.id
      INNER JOIN candidates c ON v.candidate_id = c.id
      ORDER BY v.id ASC
    `);
    res.json(rows);
  } catch (error) {
    console.error('Error en getVotes:', error);
    res.status(500).json({ error: 'Error interno del servidor.' });
  }
};

// GET /votes/statistics - Obtener estadísticas de la votación
const getStatistics = async (req, res) => {
  try {
    const [[{ total_voters_voted }]] = await pool.query(
      'SELECT COUNT(*) AS total_voters_voted FROM voters WHERE has_voted = TRUE'
    );

    const [[{ total_votes }]] = await pool.query(
      'SELECT COUNT(*) AS total_votes FROM votes'
    );

    const [candidates] = await pool.query(
      'SELECT id, name, party, votes FROM candidates ORDER BY votes DESC, name ASC'
    );

    const results = candidates.map(c => ({
      candidate_id: c.id,
      name: c.name,
      party: c.party,
      votes: c.votes,
      percentage: total_votes > 0
        ? Number(((c.votes / total_votes) * 100).toFixed(2))
        : 0
    }));

    res.json({
      total_voters_voted,
      total_votes,
      candidates: results
    });
  } catch (error) {
    console.error('Error en getStatistics:', error);
    res.status(500).json({ error: 'Error interno del servidor.' });
  }
};

module.exports = {
  createVote,
  getVotes,
  getStatistics
};
