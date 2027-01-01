import jwt from 'jsonwebtoken';

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not configured in environment variables');
  }
  return secret;
};

/**
 * Generate a signed JWT for an authenticated user.
 */
export const generateToken = (user) => {
  const payload = {
    id: user._id?.toString ? user._id.toString() : user.id,
    role: user.role,
  };

  return jwt.sign(payload, getJwtSecret(), {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

/**
 * Verify a JWT and return its decoded payload.
 */
export const verifyToken = (token) => {
  return jwt.verify(token, getJwtSecret());
};

/**
 * Strip sensitive fields (like password) before returning a user in API responses.
 */
export const sanitizeUser = (user) => {
  if (!user) return null;
  const plain = typeof user.toObject === 'function' ? user.toObject() : { ...user };

  return {
    id: plain._id?.toString ? plain._id.toString() : plain.id,
    name: plain.name,
    email: plain.email,
    role: plain.role,
    skills: plain.skills || [],
    bio: plain.bio || '',
    location: plain.location || '',
    avatar: plain.avatar || '',
    college: plain.college || '',
    educationLevel: plain.educationLevel || '',
    createdAt: plain.createdAt,
    updatedAt: plain.updatedAt,
  };
};
