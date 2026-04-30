-- ============================================================
-- Vehicle Rental Management System — Full Schema
-- ============================================================

DROP DATABASE IF EXISTS vehicle_rental_db;
CREATE DATABASE vehicle_rental_db;
USE vehicle_rental_db;

-- ------------------------------------------------------------
-- Admin Table (NEW)
-- ------------------------------------------------------------
CREATE TABLE admin (
    admin_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL
);

-- ------------------------------------------------------------
-- Customer Table (added email UNIQUE + password)
-- ------------------------------------------------------------
CREATE TABLE customer (
    customer_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    phone VARCHAR(15) UNIQUE,
    license_number VARCHAR(50),
    password VARCHAR(255) NOT NULL
);

-- ------------------------------------------------------------
-- Employee Table (added email, password, profile_complete)
-- ------------------------------------------------------------
CREATE TABLE employee (
    employee_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    phone_number VARCHAR(15) UNIQUE,
    role VARCHAR(50) DEFAULT 'Fleet Associate',
    password VARCHAR(255) NOT NULL,
    profile_complete BOOLEAN DEFAULT FALSE
);

-- ------------------------------------------------------------
-- Vehicle Table
-- ------------------------------------------------------------
CREATE TABLE vehicle (
    vehicle_id INT AUTO_INCREMENT PRIMARY KEY,
    vehicle_number VARCHAR(20) UNIQUE,
    type VARCHAR(50),
    brand VARCHAR(50),
    fuel_type VARCHAR(20),
    rent_per_day INT,
    status BOOLEAN DEFAULT TRUE,
    quantity INT CHECK (quantity >= 0),
    image_url VARCHAR(500) DEFAULT NULL
);

-- ------------------------------------------------------------
-- Bookings Table (with status state machine)
-- ------------------------------------------------------------
CREATE TABLE bookings (
    booking_id INT AUTO_INCREMENT PRIMARY KEY,
    customer_id INT,
    vehicle_id INT,
    employee_id INT,
    booking_date DATE,
    start_date DATE,
    end_date DATE,
    total_days INT,
    total_amount INT DEFAULT 0,
    status VARCHAR(20) DEFAULT 'PENDING',
    FOREIGN KEY (customer_id) REFERENCES customer(customer_id),
    FOREIGN KEY (vehicle_id) REFERENCES vehicle(vehicle_id),
    FOREIGN KEY (employee_id) REFERENCES employee(employee_id)
);

-- ------------------------------------------------------------
-- Payment Table
-- ------------------------------------------------------------
CREATE TABLE payment (
    payment_id INT AUTO_INCREMENT PRIMARY KEY,
    booking_id INT,
    payment_date DATE,
    payment_mode VARCHAR(20),
    amount INT,
    FOREIGN KEY (booking_id) REFERENCES bookings(booking_id),
    CHECK (payment_mode IN ('UPI', 'CASH', 'CARD'))
);

-- ============================================================
-- SEED DATA
-- ============================================================

-- Default Admin (password: password123)
INSERT INTO admin (name, email, password) VALUES
('System Admin', 'admin@vrms.com', '$2a$10$qxwlknTQ8tGIIPue.r7OqOTuWnKrw2C4gQ0c1YhtxhgXJknJss/GC');

-- Employees (password: password123)
INSERT INTO employee (name, email, phone_number, role, password, profile_complete) VALUES
('Rahul Sharma',   'rahul@vrms.com',  '9876543210', 'Fleet Associate',  '$2a$10$qxwlknTQ8tGIIPue.r7OqOTuWnKrw2C4gQ0c1YhtxhgXJknJss/GC', TRUE),
('Priya Patil',    'priya@vrms.com',  '8765432109', 'Service Manager',  '$2a$10$qxwlknTQ8tGIIPue.r7OqOTuWnKrw2C4gQ0c1YhtxhgXJknJss/GC', TRUE),
('Amit Deshmukh',  'amit@vrms.com',   '9123456780', 'Fleet Associate',  '$2a$10$qxwlknTQ8tGIIPue.r7OqOTuWnKrw2C4gQ0c1YhtxhgXJknJss/GC', FALSE),
('Sneha Kulkarni', 'sneha@vrms.com',  '9988776655', 'Service Manager',  '$2a$10$qxwlknTQ8tGIIPue.r7OqOTuWnKrw2C4gQ0c1YhtxhgXJknJss/GC', FALSE);

-- Vehicles with curated Unsplash images
INSERT INTO vehicle (vehicle_number, type, brand, fuel_type, rent_per_day, status, quantity, image_url) VALUES
('MH12AB1234', 'Sedan',     'Honda City',      'Petrol',   1500, TRUE,  3, 'https://images.unsplash.com/photo-1619767886558-efdc259cde1a?w=600&q=80'),
('MH12CD5678', 'Bike',      'KTM Duke',        'Petrol',    700, TRUE,  5, 'https://images.unsplash.com/photo-1558981806-ec527fa84c39?w=600&q=80'),
('MH12EF9012', 'SUV',       'Hyundai Creta',   'Diesel',   1800, TRUE,  2, 'https://images.unsplash.com/photo-1583121274602-3e2820c69888?w=600&q=80'),
('MH14GH3456', 'Sedan',     'Maruti Ciaz',     'Petrol',   1200, TRUE,  4, 'https://images.unsplash.com/photo-1550355291-bbee04a92027?w=600&q=80'),
('MH14IJ7890', 'SUV',       'Tata Harrier',    'Diesel',   2200, TRUE,  2, 'https://images.unsplash.com/photo-1549317661-bd32c8ce0afa?w=600&q=80'),
('MH14KL1122', 'Hatchback', 'Maruti Swift',    'Petrol',    900, TRUE,  6, 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=600&q=80'),
('MH14MN3344', 'Sedan',     'Honda Civic',     'Petrol',   2000, TRUE,  2, 'https://images.unsplash.com/photo-1542362567-b07e54358753?w=600&q=80'),
('MH14OP5566', 'Bike',      'Royal Enfield',   'Petrol',    800, TRUE,  4, 'https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?w=600&q=80'),
('MH14QR7788', 'SUV',       'Mahindra XUV700', 'Diesel',   2500, TRUE,  1, 'https://images.unsplash.com/photo-1606611013016-969c19ba27d5?w=600&q=80'),
('MH14ST9900', 'Hatchback', 'Hyundai i20',     'Petrol',   1000, TRUE,  3, 'https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=600&q=80');

-- Sample customer (password: password123)
INSERT INTO customer (name, email, phone, license_number, password) VALUES
('Demo Customer', 'demo@customer.com', '9999900000', 'DL-0420110012345', '$2a$10$qxwlknTQ8tGIIPue.r7OqOTuWnKrw2C4gQ0c1YhtxhgXJknJss/GC');

-- Sample bookings
INSERT INTO bookings (customer_id, vehicle_id, employee_id, booking_date, start_date, end_date, total_days, total_amount, status) VALUES
(1, 1, 1, '2026-04-10', '2026-04-15', '2026-04-18', 3, 4500, 'COMPLETE'),
(1, 3, 2, '2026-04-12', '2026-04-20', '2026-04-25', 5, 9000, 'PENDING'),
(1, 2, 1, '2026-04-14', '2026-04-22', '2026-04-24', 2, 1400, 'PENDING');

-- Sample payments
INSERT INTO payment (booking_id, payment_date, payment_mode, amount) VALUES
(1, '2026-04-10', 'UPI', 4500);
