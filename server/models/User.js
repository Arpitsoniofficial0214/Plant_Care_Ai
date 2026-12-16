const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      trim: true,
      lowercase: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 6,
      select: false,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    versionKey: false,
  }
);

userSchema.pre('save', async function hashUserPassword() {
  if (!this.isModified('password')) return;
  if (this.password && this.password.startsWith('scrypt:')) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

userSchema.methods.comparePassword = async function comparePassword(candidatePassword) {
  if (!candidatePassword || !this.password) return false;

  // Support legacy Werkzeug scrypt hashes if present
  if (this.password.startsWith('scrypt:')) {
    const parts = this.password.split('$');
    if (parts.length !== 3) return false;
    const [method, salt, expectedHex] = parts;
    const params = method.split(':');
    const N = parseInt(params[1] || '32768', 10);
    const r = parseInt(params[2] || '8', 10);
    const p = parseInt(params[3] || '1', 10);
    try {
      const expectedBuf = Buffer.from(expectedHex, 'hex');
      const derivedBuf = crypto.scryptSync(candidatePassword, salt, expectedBuf.length, {
        N,
        r,
        p,
        maxmem: 128 * 1024 * 1024,
      });
      return derivedBuf.length === expectedBuf.length && crypto.timingSafeEqual(derivedBuf, expectedBuf);
    } catch {
      return false;
    }
  }

  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.toSafeObject = function toSafeObject() {
  return {
    id: this._id.toString(),
    name: this.name,
    username: this.name,
    email: this.email,
    createdAt: this.createdAt,
  };
};

module.exports = mongoose.model('User', userSchema);
