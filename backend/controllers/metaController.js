const { getAcademicMeta } = require('../services/metaService');

async function getAcademicOptions(_req, res) {
  res.json(getAcademicMeta());
}

module.exports = { getAcademicOptions };
