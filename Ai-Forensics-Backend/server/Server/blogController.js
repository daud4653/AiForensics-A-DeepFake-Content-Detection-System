// Blog business logic: fetch blog posts

import Blog from '../Tables/Blog.js';

const blogController = {
  async getBlogs() {
    try {
      console.log('Fetching all blogs');
      const blogs = await Blog.find().sort({ createdAt: -1 });
      console.log(`Found ${blogs.length} blogs`);
      return blogs;
    } catch (error) {
      console.error('Get blogs error:', error);
      throw error;
    }
  },
  async getBlogById(blogId) {
    try {
      console.log('Fetching blog by ID:', blogId);
      const blog = await Blog.findById(blogId);
      if (!blog) {
        console.log('Blog not found:', blogId);
      }
      return blog;
    } catch (error) {
      console.error('Get blog by ID error:', error);
      throw error;
    }
  },
  async createBlog(blogData) {
    try {
      console.log('Creating new blog:', blogData);
      const blog = new Blog(blogData);
      await blog.save();
      console.log('Blog created successfully:', blog._id);
      return blog;
    } catch (error) {
      console.error('Create blog error:', error);
      throw error;
    }
  },
  async updateBlog(blogId, updateData) {
    try {
      console.log('Updating blog:', blogId, updateData);
      const blog = await Blog.findByIdAndUpdate(blogId, updateData, { new: true });
      if (!blog) {
        throw new Error('Blog not found');
      }
      console.log('Blog updated successfully:', blog._id);
      return blog;
    } catch (error) {
      console.error('Update blog error:', error);
      throw error;
    }
  },
  async deleteBlog(blogId) {
    try {
      console.log('Deleting blog:', blogId);
      const blog = await Blog.findByIdAndDelete(blogId);
      if (!blog) {
        throw new Error('Blog not found');
      }
      console.log('Blog deleted successfully:', blogId);
      return { success: true, message: 'Blog deleted successfully' };
    } catch (error) {
      console.error('Delete blog error:', error);
      throw error;
    }
  }
};

export default blogController;
