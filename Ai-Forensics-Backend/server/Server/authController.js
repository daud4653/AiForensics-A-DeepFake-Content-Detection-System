// Authentication business logic: login, register, Google sign-in, password reset

import mongoose from 'mongoose';
import User from '../Tables/User.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

// In-memory user storage for demo purposes
const users = [];

const authController = {
  async login(email, password) {
    try {
      console.log('Attempting login for email:', email);
      const user = await User.findOne({ email }).maxTimeMS(30000);
      if (!user) throw new Error('User not found');
      if (!user.password) throw new Error('No password set for this user');
      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) throw new Error('Invalid credentials');
      console.log('Login successful for user:', user.email);
      return user;
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    }
  },
  async register(userData) {
    try {
      console.log('Attempting registration for email:', userData.email);
      const { email, password, name } = userData;
      const existing = await User.findOne({ email }).maxTimeMS(30000);
      if (existing) throw new Error('Email already registered');
      const hash = await bcrypt.hash(password, 10);
      const user = new User({ ...userData, password: hash });
      await user.save();
      console.log('Registration successful for user:', user.email);
      return user;
    } catch (error) {
      console.error('Register error:', error);
      throw error;
    }
  },
  async googleSignIn(googleToken) {
    try {
      console.log('Google token received:', googleToken ? 'Token present' : 'No token');
      
      // For demo: just decode token (in real app, verify with Google API)
      const decoded = jwt.decode(googleToken);
      console.log('Decoded token:', decoded);
      
      if (!decoded || !decoded.email) {
        console.error('Invalid Google token - missing email');
        throw new Error('Invalid Google token');
      }
      
      console.log('Looking for user with email:', decoded.email);
      let user = await User.findOne({ email: decoded.email });
      
      if (!user) {
        console.log('Creating new user for:', decoded.email);
        user = new User({
          name: decoded.name,
          email: decoded.email,
          googleId: decoded.sub,
          avatar: decoded.picture
        });
        await user.save();
        console.log('New user created:', user);
      } else {
        console.log('Existing user found:', user);
      }
      
      return user;
    } catch (error) {
      console.error('Google sign-in error:', error);
      throw error;
    }
  },
  async resetPassword(email) {
    // For demo: just return true (in real app, send email)
    const user = await User.findOne({ email });
    if (!user) throw new Error('User not found');
    // Here you would send a reset email
    return true;
  }
};

export default authController;
