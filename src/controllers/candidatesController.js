const pool = require('../config/db');

// POST /candidates - Registrar un nuevo candidato
const createCandidate = async (req, res) => {
  try {
    const { name, party } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        error: 'El campo name es obligatorio.'
      });
    }

    const cleanName = name.trim();
    const cleanParty = party && party.trim() ? party.trim() : null;

    // Validar que el candidato no esté registrado como votante
    const [existingVoter] = await pool.query(
      'SELECT id FROM voters WHERE LOWER(name) = LOWER(?)',
      [cleanName]
    );
    if (existingVoter.length > 0) {
      return res.status(409).json({
        error: 'Esta persona ya está registrada como votante y no puede ser candidato.'
      });
    }

    // Evitar candidatos duplicados con el mismo nombre
    const [existingCandidate] = await pool.query(
      'SELECT id FROM candidates WHERE LOWER(name) = LOWER(?)',
      [cleanName]
    );
    if (existingCandidate.length > 0) {
      return res.status(409).json({
        error: 'Ya existe un candidato registrado con ese nombre.'
      });
    }

    const [result] = await pool.query(
      'INSERT INTO candidates (name, party, votes) VALUES (?, ?, 0)',
      [cleanName, cleanParty]
    );

    const [newCandidate] = await pool.query(
      'SELECT id, name, party, votes FROM candidates WHERE id = ?',
      [result.insertId]
    );

    res.status(201).json(newCandidate[0]);
  } catch (error) {
    console.error('Error en createCandidate:', error);
    res.status(500).json({ error: 'Error interno del servidor.' });
  }
};

// GET /candidates - Obtener lista de candidatos
const getCandidates = async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, name, party, votes FROM candidates ORDER BY id ASC'
    );
    res.json(rows);
  } catch (error) {
    console.error('Error en getCandidates:', error);
    res.status(500).json({ error: 'Error interno del servidor.' });
  }
};

// GET /candidates/:id - Obtener un candidato por ID
const getCandidateById = async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await pool.query(
      'SELECT id, name, party, votes FROM candidates WHERE id = ?',
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Candidato no encontrado.' });
    }

    res.json(rows[0]);
  } catch (error) {
    console.error('Error en getCandidateById:', error);
    res.status(500).json({ error: 'Error interno del servidor.' });
  }
};

// DELETE /candidates/:id - Eliminar un candidato
const deleteCandidate = async (req, res) => {
  const connection = await pool.getConnection();
  try {
    const { id } = req.params;
    await connection.beginTransaction();

    const [candidates] = await connection.query(
      'SELECT id FROM candidates WHERE id = ?',
      [id]
    );
    if (candidates.length === 0) {
      await connection.rollback();
      return res.status(404).json({ error: 'Candidato no encontrado.' });
    }

    // Restablecer has_voted de quienes votaron por este candidato
    await connection.query(
      `UPDATE voters 
       SET has_voted = FALSE 
       WHERE id IN (SELECT voter_id FROM votes WHERE candidate_id = ?)`,
      [id]
    );

    await connection.query('DELETE FROM candidates WHERE id = ?', [id]);
    await connection.commit();

    res.json({ message: 'Candidato eliminado correctamente.' });
  } catch (error) {
    await connection.rollback();
    console.error('Error en deleteCandidate:', error);
    res.status(500).json({ error: 'Error interno del servidor.' });
  } finally {
    connection.release();
  }
};

module.exports = {
  createCandidate,
  getCandidates,
  getCandidateById,
  deleteCandidate
};
