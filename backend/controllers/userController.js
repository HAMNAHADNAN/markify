const { EntityFactory } = require('../patterns/entityFactory');

async function getCurrentUser(req, res) {
  res.json({ user: EntityFactory.user(req.user) });
}

module.exports = { getCurrentUser };
