const API_BASE = 'http://localhost:3000/api'; // Your backend URL

class TrueTribeAPI {
    // User authentication
    static async login(telegramData) {
        try {
            const response = await fetch(`${API_BASE}/signup`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(telegramData)
            });
            return await response.json();
        } catch (error) {
            console.error('Login error:', error);
            throw error;
        }
    }

    // Campaign management
    static async createCampaign(campaignData) {
        try {
            const response = await fetch(`${API_BASE}/create-campaign`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(campaignData)
            });
            return await response.json();
        } catch (error) {
            console.error('Create campaign error:', error);
            throw error;
        }
    }

    // Get creator data
    static async getCreator(telegramId) {
        try {
            const response = await fetch(`${API_BASE}/creator/${telegramId}`);
            return await response.json();
        } catch (error) {
            console.error('Get creator error:', error);
            throw error;
        }
    }

    // Get campaign analytics
    static async getCampaigns(creatorId) {
        try {
            const response = await fetch(`${API_BASE}/campaigns/${creatorId}`);
            return await response.json();
        } catch (error) {
            console.error('Get campaigns error:', error);
            throw error;
        }
    }
}