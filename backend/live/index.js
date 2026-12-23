const { createStompServer } = require('./stomp');
const { isAdminToken } = require('../middleware/authMiddleware');
const bus = require('./bus');

const everyone = async () => true;

const attachLive = (server) => {
  const stomp = createStompServer({
    server,
    path: '/live',
    topics: {
      '/topic/floors': everyone,
      '/topic/projects': everyone,
      '/topic/leads': isAdminToken // customer details, admins only
    }
  });
  bus.attach(stomp);
  return stomp;
};

module.exports = { attachLive };
