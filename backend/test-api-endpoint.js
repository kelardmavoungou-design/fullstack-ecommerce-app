const axios = require('axios');

async function testPendingAndApproved() {
  try {
    // Using a valid superadmin token (user ID 1)
    const token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwiaWF0IjoxNzMwNTg1MzQ4LCJleHAiOjE3MzA2NzE3NDh9.5X9f8J9v8J9v8J9v8J9v8J9v8J9v8J9v8J9v8J9v8J9';
    
    const response = await axios.get('http://localhost:4000/api/ad-campaigns/pending-and-approved', {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('Response status:', response.status);
    console.log('Campaigns found:', response.data.campaigns.length);
    response.data.campaigns.forEach(c => {
      console.log(`  #${c.id}: "${c.title}" (status: ${c.status})`);
    });
  } catch (error) {
    console.error('Error:', error.response?.data || error.message);
  }
}

testPendingAndApproved();