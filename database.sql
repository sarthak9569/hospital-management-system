-- Hospital Queue System Database Schema

CREATE DATABASE IF NOT EXISTS hospital_queue;
USE hospital_queue;

-- Queue Table
CREATE TABLE IF NOT EXISTS queue (
  id INT PRIMARY KEY AUTO_INCREMENT,
  queue_number INT NOT NULL,
  patient_name VARCHAR(255) NOT NULL,
  phone VARCHAR(20),
  department_id INT DEFAULT 1,
  status ENUM('waiting', 'serving', 'completed') DEFAULT 'waiting',
  source VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  completed_at TIMESTAMP NULL,
  INDEX idx_department (department_id),
  INDEX idx_status (status),
  INDEX idx_created_at (created_at)
);

-- Departments Table
CREATE TABLE IF NOT EXISTS departments (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL UNIQUE,
  avg_consultation_time INT DEFAULT 10,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Settings Table
CREATE TABLE IF NOT EXISTS settings (
  setting_key VARCHAR(100) PRIMARY KEY,
  setting_value VARCHAR(255),
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Insert default departments
INSERT IGNORE INTO departments (id, name, avg_consultation_time) VALUES
(1, 'General Consultation', 10),
(2, 'Emergency', 5),
(3, 'Cardiology', 15),
(4, 'Orthopedics', 12);

-- Initialize settings
INSERT IGNORE INTO settings (setting_key, setting_value) VALUES
('queue_counter', '0'),
('queue_date', CURDATE());

-- Create indexes for better performance
CREATE INDEX idx_queue_status ON queue(status);
CREATE INDEX idx_queue_department ON queue(department_id);
CREATE INDEX idx_queue_created ON queue(created_at);
