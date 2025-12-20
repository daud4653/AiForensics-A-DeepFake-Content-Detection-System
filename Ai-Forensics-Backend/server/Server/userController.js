// User profile business logic: fetch/update profile

import User from '../Tables/User.js';

const userController = {
  async getProfile(userId) {
    try {
      console.log('Fetching user profile:', userId);
      const user = await User.findById(userId);
      if (!user) {
        console.log('User not found:', userId);
      }
      return user;
    } catch (error) {
      console.error('Get profile error:', error);
      throw error;
    }
  },
  async updateProfile(userId, profileData) {
    try {
      console.log('Updating user profile:', userId, profileData);
      const user = await User.findByIdAndUpdate(userId, profileData, { new: true });
      if (!user) {
        throw new Error('User not found');
      }
      console.log('Profile updated successfully:', user._id);
      return user;
    } catch (error) {
      console.error('Update profile error:', error);
      throw error;
    }
  },
  async getAllUsers() {
    try {
      console.log('Fetching all users');
      const users = await User.find().select('-password').sort({ createdAt: -1 });
      console.log(`Found ${users.length} users`);
      return users;
    } catch (error) {
      console.error('Get all users error:', error);
      throw error;
    }
  },
  async deleteUser(userId) {
    try {
      console.log('Deleting user:', userId);
      const user = await User.findByIdAndDelete(userId);
      if (!user) {
        throw new Error('User not found');
      }
      console.log('User deleted successfully:', userId);
      return { success: true, message: 'User deleted successfully' };
    } catch (error) {
      console.error('Delete user error:', error);
      throw error;
    }
  },
  async getUserStats(userId) {
    try {
      console.log('Fetching user stats:', userId);
      const user = await User.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }
      
      // Get user's media count (you'll need to import Media model)
      const Media = (await import('../Tables/Media.js')).default;
      const mediaCount = await Media.countDocuments({ user: userId });
      
      const stats = {
        userId: user._id,
        name: user.name,
        email: user.email,
        joinDate: user.createdAt,
        mediaUploads: mediaCount,
        lastActive: new Date()
      };
      
      console.log('User stats:', stats);
      return stats;
    } catch (error) {
      console.error('Get user stats error:', error);
      throw error;
    }
  }
};

export default userController;
