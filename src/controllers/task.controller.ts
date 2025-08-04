import { Request, Response, NextFunction } from 'express';
import Task from '../models/task.model';

export const getTasks = async (req: Request & { user: any }, res: Response, next: NextFunction): Promise<any> => {
  try {
    const filter: any = { createdBy: req.user.userId };
    if (req.query.status) filter.status = req.query.status;
    if (req.query.priority) filter.priority = req.query.priority;
    const tasks = await Task.find(filter);
    res.json({ success: true, data: tasks });
  } catch (err) {
    next(err);
  }
};

export const createTask = async (req: Request & { user: any }, res: Response, next: NextFunction): Promise<any> => {
  try {
    const task = await Task.create({ ...req.body, createdBy: req.user.userId });
    // req.app.get('io').emit('taskCreated', { type: 'create', task });   // can use socket.io to broadcast message here
    res.status(201).json({ success: true, data: task });
  } catch (err) {
    next(err);
  }
};

export const getTask = async (req: Request & { user: any }, res: Response, next: NextFunction): Promise<any> => {
  try {
    const task = await Task.findOne({ _id: req.params.id, createdBy: req.user.userId });
    if (!task) return res.status(404).json({ success: false, message: 'Task not found' });
    res.json({ success: true, data: task });
  } catch (err) {
    next(err);
  }
};

export const updateTask = async (req: Request & { user: any }, res: Response, next: NextFunction): Promise<any> => {
  try {
    const task = await Task.findOneAndUpdate({ _id: req.params.id, createdBy: req.user.userId }, req.body, { new: true });
    if (!task) return res.status(404).json({ success: false, message: 'Task not found' });
    res.json({ success: true, data: task });
  } catch (err) {
    next(err);
  }
};

export const deleteTask = async (req: Request & { user: any }, res: Response, next: NextFunction): Promise<any> => {
  try {
    const task = await Task.findOneAndDelete({ _id: req.params.id, createdBy: req.user.userId });
    if (!task) return res.status(404).json({ success: false, message: 'Task not found' });
    res.json({ success: true, message: 'Task deleted' });
  } catch (err) {
    next(err);
  }
};
