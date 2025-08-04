import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import userModel from '../models/user.model';
import { ACCESS_TOKEN_SECRET, REFRESH_TOKEN_SECRET, ACCESS_TOKEN_EXPIRES_IN, REFRESH_TOKEN_EXPIRES_IN } from '../config/jwt';

export const generateTokens = (userId: string) => {
  const accessToken = jwt.sign({ userId }, ACCESS_TOKEN_SECRET, { expiresIn: ACCESS_TOKEN_EXPIRES_IN });
  const refreshToken = jwt.sign({ userId }, REFRESH_TOKEN_SECRET, { expiresIn: REFRESH_TOKEN_EXPIRES_IN });
  return { accessToken, refreshToken };
};

export const storeRefreshToken = async (userId: string, newToken: string, ip: string, userAgent: string) => {
  const user = await userModel.findById(userId);
  if (!user) return;

  const hashedToken = await bcrypt.hash(newToken, 10);
  const newTokenEntry = {
    token: hashedToken,
    createdAt: new Date(),
    ip,
    userAgent
  };

  // Keep latest 4 tokens only
  const tokens = user.refreshTokens || [];
  const updatedTokens: any = [...tokens.slice(-4), newTokenEntry];
  user.refreshTokens = updatedTokens;
  await user.save();
};

export const validateRefreshToken = async (userId: string, token: string) => {
  const user = await userModel.findById(userId);
  if (!user) return false;

  for (const t of user.refreshTokens) {
    const isMatch = await bcrypt.compare(token, t.token);
    if (isMatch) return true;
  }

  return false;
};

export const revokeRefreshToken = async (userId: string, token: string) => {
  const user = await userModel.findById(userId);
  if (!user) return;

  const hashedToken = await bcrypt.hash(token, 10);
  const updatedTokens = await Promise.all(
    user.refreshTokens.map(async (t) => {
      const match = await bcrypt.compare(hashedToken, t.token);
      return match ? null : t;
    })
  );

  user.refreshTokens = updatedTokens.filter(Boolean) as any[];
  await user.save();
};
