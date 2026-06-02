import User from '../models/user.model.js';
import {
  createAuthTokens,
  signAccessToken,
  verifyAccessToken,
  verifyRefreshToken
} from '../utils/jwt.util.js';

const nameRegex = /^[A-Za-z]+$/;
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phoneRegex = /^\+?[1-9]\d{9,15}$/;

const isAtLeast18 = (dateValue) => {
  const dob = new Date(dateValue);

  if (Number.isNaN(dob.getTime())) {
    return false;
  }

  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const monthDiff = today.getMonth() - dob.getMonth();
  const hasBirthdayPassed =
    monthDiff > 0 ||
    (monthDiff === 0 && today.getDate() >= dob.getDate());

  if (!hasBirthdayPassed) {
    age -= 1;
  }

  return age >= 18;
};

const validateSignup = (body) => {
  const errors = [];
  const data = body || {};
  const requiredFields = [
    'firstName',
    'lastName',
    'email',
    'dob',
    'phone',
    'password'
  ];

  requiredFields.forEach((field) => {
    if (!data[field]) {
      errors.push(`${field} is required`);
    }
  });

  if (data.firstName && !nameRegex.test(data.firstName)) {
    errors.push(
      'First name must contain only alphabetic characters'
    );
  }

  if (data.lastName && !nameRegex.test(data.lastName)) {
    errors.push(
      'Last name must contain only alphabetic characters'
    );
  }

  if (data.email && !emailRegex.test(data.email)) {
    errors.push('Enter a valid email address');
  }

  if (data.dob && !isAtLeast18(data.dob)) {
    errors.push('User must be at least 18 years old');
  }

  if (data.phone && !phoneRegex.test(data.phone)) {
    errors.push(
      'Enter a valid phone number with 10 to 15 digits'
    );
  }

  if (data.password && data.password.length < 8) {
    errors.push('Password must be at least 8 characters long');
  }

  return errors;
};

export const signup = async (req, res) => {
  const errors = validateSignup(req.body);

  if (errors.length) {
    return res.status(400).json({
      message: 'Validation failed',
      errors
    });
  }

  const {
    firstName,
    lastName,
    email,
    dob,
    phone,
    password
  } = req.body;

  try {
    const existingUser = await User.findOne({
      $or: [
        {
          email: email.toLowerCase()
        },
        {
          phone
        }
      ]
    });

    if (existingUser) {
      return res.status(409).json({
        message: 'User with this email or phone already exists'
      });
    }

    const user = await User.create({
      firstName,
      lastName,
      email,
      dob,
      phone,
      password
    });

    return res.status(201).json({
      message: 'User registered successfully',
      user: user.toAuthJSON()
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Failed to register user',
      error: error.message
    });
  }
};

export const signin = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      message: 'Email and password are required'
    });
  }

  try {
    const user = await User.findOne({
      email: email.toLowerCase()
    }).select('+password');

    if (!user) {
      return res.status(401).json({
        message: 'Invalid email or password'
      });
    }

    const isPasswordValid =
      await user.comparePassword(password);

    if (!isPasswordValid) {
      return res.status(401).json({
        message: 'Invalid email or password'
      });
    }

    const tokens = createAuthTokens(user);

    return res.status(200).json({
      message: 'User signed in successfully',
      user: user.toAuthJSON(),
      tokens
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Failed to sign in',
      error: error.message
    });
  }
};

export const refreshToken = async (req, res) => {
  const token =
    req.body?.refreshToken || req.headers['x-refresh-token'];

  if (!token) {
    return res.status(400).json({
      message: 'Refresh token is required'
    });
  }

  try {
    const decoded = verifyRefreshToken(token);
    const user = await User.findById(decoded.id);

    if (!user) {
      return res.status(401).json({
        message: 'Invalid refresh token'
      });
    }

    const accessToken = signAccessToken(user);

    return res.status(200).json({
      message: 'Access token refreshed successfully',
      accessToken
    });
  } catch {
    return res.status(401).json({
      message: 'Invalid or expired refresh token'
    });
  }
};

export const logout = async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ')
      ? authHeader.split(' ')[1]
      : null;
    if (token) {
      try {
        verifyAccessToken(token);
      } catch (error) {
        console.error(
          'Error verifying token during logout:',
          error.message
        );
      }
    }

    res.clearCookie('accessToken');
    res.clearCookie('refreshToken');

    return res.status(200).json({
      status: true,
      message: 'Logout successfully'
    });
  } catch {
    return res.status(500).json({
      status: false,
      message: 'Internal server error'
    });
  }
};
