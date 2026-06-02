import jwt from 'jsonwebtoken';
import User from '../models/user.model.js';
import {
  signAccessToken,
  verifyAccessToken,
  verifyRefreshToken
} from '../utils/jwt.util.js';

const getBearerToken = (req) => {
  const authorization = req.headers.authorization;

  if (!authorization?.startsWith('Bearer ')) {
    return null;
  }

  return authorization.split(' ')[1];
};

const getRefreshToken = (req) => {
  return (
    req.headers['x-refresh-token'] ||
    req.body?.refreshToken ||
    req.cookies?.refreshToken
  );
};

export const protect = async (req, res, next) => {
  const accessToken = getBearerToken(req);

  if (!accessToken) {
    return res.status(401).json({
      message: 'Access token is required'
    });
  }

  try {
    const decoded = verifyAccessToken(accessToken);
    req.user = decoded;
    return next();
  } catch (error) {
    if (error.name !== 'TokenExpiredError') {
      return res.status(401).json({
        message: 'Invalid access token'
      });
    }

    const refreshToken = getRefreshToken(req);

    if (!refreshToken) {
      return res.status(401).json({
        message: 'Access token expired. Refresh token is required.'
      });
    }

    try {
      const decodedRefreshToken =
        verifyRefreshToken(refreshToken);

      const user = await User.findById(decodedRefreshToken.id);

      if (!user) {
        return res.status(401).json({
          message: 'Invalid refresh token'
        });
      }

      const newAccessToken = signAccessToken(user);
      res.setHeader('x-access-token', newAccessToken);
      req.user = jwt.decode(newAccessToken);

      return next();
    } catch {
      return res.status(401).json({
        message: 'Invalid or expired refresh token'
      });
    }
  }
};
