import mongoose, { Document, Schema } from 'mongoose';
import bcrypt from 'bcryptjs';

interface RefreshTokenMetadata {
  token: string;
  createdAt: Date;
  ip: string;
  userAgent: string;
}


export interface IUser extends Document {
  name: string;
  username: string;
  password: string;
  refreshTokens: RefreshTokenMetadata[];
  comparePassword(password: string): Promise<boolean>;
}

const RefreshTokenSchema = new Schema<RefreshTokenMetadata>({
  token: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
  ip: { type: String, required: true },
  userAgent: { type: String, required: true },
});

const userSchema = new Schema<IUser>({
  name: { type: String, required: true },
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  refreshTokens: { type: [RefreshTokenSchema], default: [] },
}, { timestamps: true });

userSchema.pre<IUser>('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

userSchema.methods.comparePassword = function (password: string): Promise<boolean> {
  return bcrypt.compare(password, this.password);
};

export default mongoose.model<IUser>('User', userSchema);
