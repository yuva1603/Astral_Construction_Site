// Routes call publish() without knowing whether a live server is attached.
let target = null;

module.exports = {
  attach: (stomp) => { target = stomp; },
  publish: (topic, payload) => { if (target) target.publish(topic, payload); }
};
