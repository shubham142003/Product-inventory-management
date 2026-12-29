-- ============================================================
-- Product Inventory Management System - MySQL Setup Script
-- ============================================================

-- Step 1: Create the database
CREATE DATABASE IF NOT EXISTS inventory_db
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

-- Step 2: Select the database
USE inventory_db;

-- Step 3: Create the products table
CREATE TABLE IF NOT EXISTS products (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    sku VARCHAR(50) NOT NULL UNIQUE,
    category VARCHAR(100) NOT NULL,
    quantity INT NOT NULL DEFAULT 0,
    price DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    description VARCHAR(500),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT chk_quantity_non_negative CHECK (quantity >= 0),
    CONSTRAINT chk_price_non_negative CHECK (price >= 0)
);

-- Step 4: Verify table structure
DESCRIBE products;

-- Step 5: Insert sample products (safe to skip if you want an empty table)
INSERT IGNORE INTO products (name, sku, category, quantity, price, description) VALUES
    ('Wireless Mouse', 'ELEC-1001', 'Electronics', 45, 24.99, 'Ergonomic 2.4GHz wireless optical mouse'),
    ('Mechanical Keyboard', 'ELEC-1002', 'Electronics', 8, 79.50, 'Compact tenkeyless keyboard with tactile switches'),
    ('USB-C Hub 7-in-1', 'ACC-2001', 'Accessories', 32, 34.00, 'HDMI, USB 3.0, SD card reader, and PD charging'),
    ('Standing Desk Lamp', 'OFF-3001', 'Office', 5, 49.99, 'LED desk lamp with adjustable brightness'),
    ('Laptop Stand', 'ACC-2002', 'Accessories', 0, 29.99, 'Foldable aluminum laptop riser');

-- Step 6: View inserted rows
SELECT * FROM products;
