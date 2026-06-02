import jwt from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';

const ACCESS_TOKEN_EXPIRES_IN = '24h';
const REFRESH_TOKEN_EXPIRES_IN = '7d';

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error('JWT_SECRET is missing in environment variables');
  }

  return secret;
};

export const signAccessToken = (user) => {
  return jwt.sign(
    {
      id: user._id.toString(),
      email: user.email,
      jti: randomUUID()
    },
    getJwtSecret(),
    {
      expiresIn: ACCESS_TOKEN_EXPIRES_IN
    }
  );
};

export const signRefreshToken = (user) => {
  return jwt.sign(
    {
      id: user._id.toString(),
      jti: randomUUID(),
      tokenType: 'refresh'
    },
    getJwtSecret(),
    {
      expiresIn: REFRESH_TOKEN_EXPIRES_IN
    }
  );
};

export const verifyAccessToken = (token) => {
  return jwt.verify(token, getJwtSecret());
};

export const verifyRefreshToken = (token) => {
  const decoded = jwt.verify(token, getJwtSecret());

  if (decoded.tokenType !== 'refresh') {
    throw new Error('Invalid refresh token');
  }

  return decoded;
};

export const createAuthTokens = (user) => {
  return {
    accessToken: signAccessToken(user),
    refreshToken: signRefreshToken(user)
  };
};
