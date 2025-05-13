import { Request, Response, NextFunction } from 'express';
import User from '../models/user.model';
import jwt from 'jsonwebtoken';

export const register = async (req: Request, res: Response, next: NextFunction): Promise<any> => {
  try {
    const { name, email, password } = req.body;
    const user = new User({ name, username: email, password });
    await user.save();
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET as string);
    res.status(201).json({ success: true, token });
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
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET as string);
    res.json({ success: true, token });
  } catch (err) {
    next(err);
  }
};
