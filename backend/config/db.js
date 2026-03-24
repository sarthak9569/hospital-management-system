const mysql = require('mysql2/promise');

// Check if we should use mock data (for development without MySQL)
const useMockData = process.env.USE_MOCK_DB === 'true' || !process.env.DB_HOST;

if (useMockData) {
  console.log('Using mock database for development');
  
  // Mock data storage
  let mockQueue = [];
  let queueCounter = 0;
  let mockSettings = {
    queue_counter: 0,
    queue_date: new Date().toISOString().split('T')[0]
  };

  // Mock database module
  const mockPool = {
    query: async (sql, params) => {
      // Simulate query responses
      if (sql.includes('INSERT INTO queue')) {
        queueCounter++;
        const query = sql.toLowerCase();
        const timeoutMs = Math.floor(Math.random() * 200);
        
        await new Promise(r => setTimeout(r, timeoutMs));
        
        const id = mockQueue.length + 1;
        mockQueue.push({
          id,
          queue_number: queueCounter,
          patient_name: params[1],
          phone: params[2],
          department_id: params[3],
          status: params[5],
          source: params[6],
          created_at: new Date(),
          completed_at: null
        });
        
        return [{ insertId: id }];
      }
      
      if (sql.includes('SELECT * FROM queue WHERE id =')) {
        const id = params[0];
        const patient = mockQueue.find(q => q.id == id);
        return [patient ? [patient] : []];
      }
      
      if (sql.includes('COUNT(*) as position')) {
        return [[{ position: Math.max(0, Math.random() * 5 | 0) }]];
      }
      
      if (sql.includes('SELECT * FROM queue WHERE')) {
        return [mockQueue.filter(q => 
          q.status === 'waiting' || q.status === 'serving'
        )];
      }
      
      if (sql.includes('UPDATE queue SET status')) {
        const id = params[1];
        const queue = mockQueue.find(q => q.id == id);
        if (queue) {
          queue.status = params[0];
          if (params[0] === 'completed') queue.completed_at = new Date();
        }
        return [{ affectedRows: 1 }];
      }
      
      if (sql.includes('COUNT(CASE WHEN status')) {
        return [[{
          waiting: Math.max(0, Math.random() * 10 | 0),
          serving: Math.random() > 0.7 ? 1 : 0,
          completed: Math.random() * 20 | 0,
          avg_time: 12
        }]];
      }
      
      return [[]];
    }
  };

  module.exports = mockPool;
} else {
  const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'hospital_queue',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
  });

  module.exports = pool;
}