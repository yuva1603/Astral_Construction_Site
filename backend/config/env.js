// The signing key must come from the environment. A key written in the code is public.
const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not set. Add it to the environment before starting the API.');
  }
  return secret;
};

module.exports = { getJwtSecret };
