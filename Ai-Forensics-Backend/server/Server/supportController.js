// Support business logic: handle support requests

import SupportRequest from '../Tables/SupportRequest.js';

const supportController = {
  async submitSupportRequest(userId, message) {
    try {
      console.log('Submitting support request:', { userId, message });
      const req = new SupportRequest({ user: userId, message });
      await req.save();
      console.log('Support request submitted successfully:', req._id);
      return req;
    } catch (error) {
      console.error('Submit support request error:', error);
      throw error;
    }
  },
  async getSupportRequests() {
    try {
      console.log('Fetching all support requests');
      const requests = await SupportRequest.find().populate('user').sort({ createdAt: -1 });
      console.log(`Found ${requests.length} support requests`);
      return requests;
    } catch (error) {
      console.error('Get support requests error:', error);
      throw error;
    }
  },
  async getSupportRequestById(requestId) {
    try {
      console.log('Fetching support request by ID:', requestId);
      const request = await SupportRequest.findById(requestId).populate('user');
      if (!request) {
        console.log('Support request not found:', requestId);
      }
      return request;
    } catch (error) {
      console.error('Get support request by ID error:', error);
      throw error;
    }
  },
  async updateSupportRequest(requestId, updateData) {
    try {
      console.log('Updating support request:', requestId, updateData);
      const request = await SupportRequest.findByIdAndUpdate(requestId, updateData, { new: true }).populate('user');
      if (!request) {
        throw new Error('Support request not found');
      }
      console.log('Support request updated successfully:', request._id);
      return request;
    } catch (error) {
      console.error('Update support request error:', error);
      throw error;
    }
  },
  async deleteSupportRequest(requestId) {
    try {
      console.log('Deleting support request:', requestId);
      const request = await SupportRequest.findByIdAndDelete(requestId);
      if (!request) {
        throw new Error('Support request not found');
      }
      console.log('Support request deleted successfully:', requestId);
      return { success: true, message: 'Support request deleted successfully' };
    } catch (error) {
      console.error('Delete support request error:', error);
      throw error;
    }
  },
  async getSupportStats() {
    try {
      console.log('Fetching support stats');
      const totalRequests = await SupportRequest.countDocuments();
      const openRequests = await SupportRequest.countDocuments({ status: 'open' });
      const closedRequests = await SupportRequest.countDocuments({ status: 'closed' });
      
      const stats = {
        total: totalRequests,
        open: openRequests,
        closed: closedRequests,
        responseRate: totalRequests > 0 ? ((closedRequests / totalRequests) * 100).toFixed(2) : 0
      };
      
      console.log('Support stats:', stats);
      return stats;
    } catch (error) {
      console.error('Get support stats error:', error);
      throw error;
    }
  }
};

export default supportController;
