import { Request, Response, NextFunction } from 'express';
import User from '../models/user.model';
import jwt from 'jsonwebtoken';
import { generateTokens, revokeRefreshToken, storeRefreshToken, validateRefreshToken } from '../services/authService';
import { REFRESH_TOKEN_SECRET } from '../config/jwt';

export const register = async (req: Request, res: Response, next: NextFunction): Promise<any> => {
  try {
    const { name, email, password } = req.body;
    const user = new User({ name, username: email, password });
    await user.save();
    res.status(201).json({ success: true, message: 'User registered successfully' });
  } catch (err) {
    next(err);
  }
};

export const login = async (req: Request, res: Response, next: NextFunction): Promise<any> => {
  try {
    const user = await User.findOne({ username: req.body.email });
    if (!user || !(await user.comparePassword(req.body.password))) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }
    const { accessToken, refreshToken } = generateTokens(user._id.toString());
    await storeRefreshToken(user._id.toString(), refreshToken, req.ip, req.headers['user-agent']);

    res
      .cookie('accessToken', accessToken, {
        httpOnly: true,
        secure: true,
        sameSite: 'strict',
        maxAge: 2 * 60 * 1000, // 2 minutes
      })
      .cookie('refreshToken', refreshToken, {
        httpOnly: true,
        secure: true,
        sameSite: 'strict',
        path: '/api/auth/refresh-token',
        maxAge: 1 * 24 * 60 * 60 * 1000,  // 1 day
      })
      .sendStatus(204);
  } catch (err) {
    next(err);
  }
};

export const refreshToken = async (req: Request, res: Response): Promise<any> => {
  const token = req.cookies.refreshToken;
  if (!token) return res.status(401).json({ message: 'No refresh token provided' });

  try {
    const payload: any = jwt.verify(token, REFRESH_TOKEN_SECRET);
    const user = await User.findById(payload.userId);
    if (!user) return res.status(403).json({ message: 'User not found' });

    const { accessToken, refreshToken: newRefreshToken } = generateTokens(payload.userId);
    await revokeRefreshToken(payload.userId, token);
    await storeRefreshToken(payload.userId, newRefreshToken, req.ip, req.headers['user-agent']);

    res
      .cookie('accessToken', accessToken, {
        httpOnly: true,
        secure: true,
        sameSite: 'strict',
        maxAge: 15 * 60 * 1000,
      })
      .cookie('refreshToken', newRefreshToken, {
        httpOnly: true,
        secure: true,
        sameSite: 'strict',
        path: '/api/auth/refresh-token',
        maxAge: 7 * 24 * 60 * 60 * 1000,
      })
      .sendStatus(204);
  } catch {
    res.status(403).json({ message: 'Invalid or expired token' });
  }
};


export const logout = async (req: Request, res: Response) => {
  const token = req.cookies.refreshToken;
  if (token) {
    try {
      const payload: any = jwt.verify(token, REFRESH_TOKEN_SECRET);
      const user = await User.findById(payload.userId);
      if (user) {
        await revokeRefreshToken(payload.userId, token);
      }
    } catch (err) {
      // token already invalid
    }
  }

  res
    .clearCookie('accessToken')
    .clearCookie('refreshToken', { path: '/api/auth/refresh-token' })
    .sendStatus(204);
};
