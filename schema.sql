CREATE DATABASE IF NOT EXISTS tennis_booking;
USE tennis_booking;

CREATE TABLE IF NOT EXISTS courts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    type ENUM('Indoor', 'Outdoor') NOT NULL,
    image VARCHAR(255),
    price_per_session DECIMAL(10, 2) DEFAULT 150000.00
);

CREATE TABLE IF NOT EXISTS bookings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_name VARCHAR(100) NOT NULL,
    court_id INT,
    time_slot VARCHAR(50) NOT NULL,
    addons VARCHAR(255),
    payment_status ENUM('Paid', 'Unpaid') DEFAULT 'Unpaid',
    total_price DECIMAL(10, 2) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (court_id) REFERENCES courts(id)
);

-- Seed Courts with Premium Images (All Tennis)
INSERT INTO courts (name, type, image, price_per_session) VALUES
('Tennis Court Alpha (Grand Slam)', 'Indoor', 'https://images.unsplash.com/photo-1595435063385-888bbec9a0c4?auto=format&fit=crop&q=80&w=800', 250000),
('Tennis Court Beta (Pro)', 'Indoor', 'https://images.unsplash.com/photo-1622279457486-62dcc4a4bd13?auto=format&fit=crop&q=80&w=800', 200000),
('Tennis Court Gamma (Skyline)', 'Outdoor', 'https://images.unsplash.com/photo-1554068865-24cecd4e34b8?auto=format&fit=crop&q=80&w=800', 120000),
('Tennis Court Delta (Garden)', 'Outdoor', 'https://images.unsplash.com/photo-1599474924187-334a4ae5bd3c?auto=format&fit=crop&q=80&w=800', 120000),
('Tennis Court Epsilon (Elite)', 'Indoor', 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&q=80&w=800', 200000),
('Tennis Court Zeta (Breeze)', 'Outdoor', 'https://images.unsplash.com/photo-1613918431703-aa80e3223067?auto=format&fit=crop&q=80&w=800', 120000),
('Tennis Court Eta (Prime)', 'Indoor', 'https://images.unsplash.com/photo-1542144557-15b0c534ee9b?auto=format&fit=crop&q=80&w=800', 200000),
('Tennis Court Theta (Sunset)', 'Outdoor', 'https://images.unsplash.com/photo-1627231468160-c9716e255479?auto=format&fit=crop&q=80&w=800', 120000),
('Tennis Court Iota (Crystal)', 'Indoor', 'https://images.unsplash.com/photo-1552667466-07770ae110d0?auto=format&fit=crop&q=80&w=800', 200000),
('Tennis Court Kappa (Executive)', 'Outdoor', 'https://images.unsplash.com/photo-1531315630201-bb15b9966a1c?auto=format&fit=crop&q=80&w=800', 250000);
