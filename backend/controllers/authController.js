const authService = require('../services/authService');
const { EntityFactory } = require('../patterns/entityFactory');

async function signup(req, res) {
  const result = await authService.signup(req.body);
  res.status(201).json(result);
}

async function verify(req, res) {
  const result = await authService.verifyAccount(req.body);
  res.json(result);
}

async function login(req, res) {
  const result = await authService.login(req.body);
  res.json(result);
}

async function me(req, res) {
  res.json({ user: EntityFactory.user(req.user) });
}

async function updateMe(req, res) {
  const user = await authService.updateProfile(req.user, req.body);
  res.json({ user });
}

async function logout(req, res) {
  await authService.logout(req.session.id);
  res.status(204).send();
}

module.exports = { signup, verify, login, me, updateMe, logout };
