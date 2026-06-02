import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';

const nameRegex = /^[A-Za-z]+$/;
const phoneRegex = /^\+?[1-9]\d{9,14}$/;

const isAtLeast18 = (value) => {
  if (!value) {
    return false;
  }

  const dob = new Date(value);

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

const userSchema = new mongoose.Schema(
  {
    firstName: {
      type: String,
      required: true,
      trim: true,
      match: [
        nameRegex,
        'First name must contain only alphabetic characters'
      ]
    },
    lastName: {
      type: String,
      required: true,
      trim: true,
      match: [
        nameRegex,
        'Last name must contain only alphabetic characters'
      ]
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        'Enter a valid email address'
      ]
    },
    dob: {
      type: Date,
      required: true,
      validate: {
        validator: isAtLeast18,
        message: 'User must be at least 18 years old'
      }
    },
    phone: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      match: [
        phoneRegex,
        'Enter a valid phone number with 10 to 15 digits'
      ]
    },
    password: {
      type: String,
      required: true,
      minlength: 8,
      select: false
    }
  },
  {
    timestamps: true
  }
);

userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) {
    return;
  }

  this.password = await bcrypt.hash(this.password, 12);
});

userSchema.methods.comparePassword = function comparePassword(
  password
) {
  return bcrypt.compare(password, this.password);
};

userSchema.methods.toAuthJSON = function toAuthJSON() {
  return {
    id: this._id,
    firstName: this.firstName,
    lastName: this.lastName,
    email: this.email,
    dob: this.dob,
    phone: this.phone
  };
};

const User = mongoose.model('User', userSchema);

export default User;
