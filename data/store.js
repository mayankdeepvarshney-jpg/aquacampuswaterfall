/**
 * In-Memory Runtime Store initialized from ./seed.js
 * Resets back to seed data whenever the server restarts.
 */
const seed = require('./seed');

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

const store = {
  users: clone(seed.users),
  tips: clone(seed.tips),
  quiz_questions: clone(seed.quiz_questions),
  quiz_answers: clone(seed.quiz_answers),
  pledges: clone(seed.pledges),
  leaks: clone(seed.leaks),
  alerts: clone(seed.alerts)
};

module.exports = store;
