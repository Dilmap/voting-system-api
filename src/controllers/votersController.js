const pool = require('../config/db');

// POST /voters - Registrar un nuevo votante
const createVoter = async (req, res) => {
  try {
    const { name, email } = req.body;

    if (!name || !name.trim() || !email || !email.trim()) {
      return res.status(400).json({
        error: 'Los campos name y email son obligatorios.'
      });
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    // Validar que el votante no esté registrado como candidato
    const [existingCandidate] = await pool.query(
      'SELECT id FROM candidates WHERE LOWER(name) = LOWER(?)',
      [cleanName]
    );
    if (existingCandidate.length > 0) {
      return res.status(409).json({
        error: 'Esta persona ya está registrada como candidato y no puede ser votante.'
      });
    }

    // Validar que el email no esté repetido
    const [existingEmail] = await pool.query(
      'SELECT id FROM voters WHERE email = ?',
      [cleanEmail]
    );
    if (existingEmail.length > 0) {
      return res.status(409).json({
        error: 'El correo electrónico ya está registrado.'
      });
    }

    const [result] = await pool.query(
      'INSERT INTO voters (name, email, has_voted) VALUES (?, ?, FALSE)',
      [cleanName, cleanEmail]
    );

    const [newVoter] = await pool.query(
      'SELECT id, name, email, has_voted FROM voters WHERE id = ?',
      [result.insertId]
    );

    res.status(201).json({
      ...newVoter[0],
      has_voted: Boolean(newVoter[0].has_voted)
    });
  } catch (error) {
    console.error('Error en createVoter:', error);
    res.status(500).json({ error: 'Error interno del servidor.' });
  }
};

// GET /voters - Obtener lista de votantes
const getVoters = async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, name, email, has_voted FROM voters ORDER BY id ASC'
    );
    const voters = rows.map(v => ({
      ...v,
      has_voted: Boolean(v.has_voted)
    }));
    res.json(voters);
  } catch (error) {
    console.error('Error en getVoters:', error);
    res.status(500).json({ error: 'Error interno del servidor.' });
  }
};

// GET /voters/:id - Obtener un votante por ID
const getVoterById = async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await pool.query(
      'SELECT id, name, email, has_voted FROM voters WHERE id = ?',
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Votante no encontrado.' });
    }

    res.json({
      ...rows[0],
      has_voted: Boolean(rows[0].has_voted)
    });
  } catch (error) {
    console.error('Error en getVoterById:', error);
    res.status(500).json({ error: 'Error interno del servidor.' });
  }
};

// DELETE /voters/:id - Eliminar un votante
const deleteVoter = async (req, res) => {
  const connection = await pool.getConnection();
  try {
    const { id } = req.params;
    await connection.beginTransaction();

    // Verificar si el votante existe y si ya emitió un voto
    const [voters] = await connection.query(
      'SELECT id FROM voters WHERE id = ?',
      [id]
    );
    if (voters.length === 0) {
      await connection.rollback();
      return res.status(404).json({ error: 'Votante no encontrado.' });
    }

    // Si ya había votado, descontar su voto del candidato correspondiente
    const [votes] = await connection.query(
      'SELECT candidate_id FROM votes WHERE voter_id = ?',
      [id]
    );
    if (votes.length > 0) {
      await connection.query(
        'UPDATE candidates SET votes = GREATEST(votes - 1, 0) WHERE id = ?',
        [votes[0].candidate_id]
      );
    }

    await connection.query('DELETE FROM voters WHERE id = ?', [id]);
    await connection.commit();

    res.json({ message: 'Votante eliminado correctamente.' });
  } catch (error) {
    await connection.rollback();
    console.error('Error en deleteVoter:', error);
    res.status(500).json({ error: 'Error interno del servidor.' });
  } finally {
    connection.release();
  }
};

module.exports = {
  createVoter,
  getVoters,
  getVoterById,
  deleteVoter
};
