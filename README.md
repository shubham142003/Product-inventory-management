# Product Inventory Management System

A full-stack Product Inventory Management System built with **HTML, CSS, and JavaScript** on the frontend, **Java + Spring Boot + Spring Data JPA** on the backend, and **MySQL** for database storage.

## Features

- Add, edit, and delete products (full CRUD)
- Live search by product name, SKU, or category
- Filter by category and stock status (`In Stock`, `Low Stock`, `Out of Stock`)
- Summary dashboard showing total products, total units, inventory value, and low-stock alerts
- Server-side validation and duplicate SKU detection
- Responsive, clean UI served directly by Spring Boot

## Tech Stack

- **Frontend:** HTML5, CSS3, Vanilla JavaScript
- **Backend:** Java 17, Spring Boot 3.3.5, Spring Data JPA (Hibernate), Spring Validation
- **Database:** MySQL 8+
- **Build Tool:** Maven

## Project Structure

```text
├── pom.xml
├── database/
│   └── schema.sql
└── src/
    └── main/
        ├── java/com/example/inventory/
        │   ├── InventoryApplication.java
        │   ├── controller/ProductController.java
        │   ├── entity/Product.java
        │   ├── exception/
        │   │   ├── GlobalExceptionHandler.java
        │   │   └── ResourceNotFoundException.java
        │   ├── repository/ProductRepository.java
        │   └── service/ProductService.java
        └── resources/
            ├── application.properties
            └── static/
                ├── index.html
                ├── style.css
                └── app.js
```

## Prerequisites

- Java JDK 17+
- Maven 3.8+
- MySQL 8+ (or MySQL Workbench)

## Database Setup (MySQL Workbench)

1. Open your local MySQL connection in **MySQL Workbench**.
2. Open a new SQL tab and run:

```sql
CREATE DATABASE IF NOT EXISTS inventory_db;
USE inventory_db;

CREATE TABLE IF NOT EXISTS products (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    sku VARCHAR(50) NOT NULL UNIQUE,
    category VARCHAR(100) NOT NULL,
    quantity INT NOT NULL DEFAULT 0,
    price DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    description VARCHAR(500),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

*(Optional)* Run `database/schema.sql` to also insert sample products.

## Configuration

Update `src/main/resources/application.properties` with your MySQL credentials:

```properties
spring.datasource.url=jdbc:mysql://localhost:3306/inventory_db?useSSL=false&serverTimezone=UTC&allowPublicKeyRetrieval=true
spring.datasource.username=root
spring.datasource.password=YOUR_MYSQL_PASSWORD
```

> **Security Note:** Never commit your real MySQL password to a public GitHub repository.

## Run Locally

1. Clone the repository:
   ```bash
   git clone https://github.com/<your-username>/<your-repo-name>.git
   cd <your-repo-name>
   ```
2. Start the Spring Boot server:
   ```bash
   mvn spring-boot:run
   ```
3. Open your browser at:
   ```text
   http://localhost:8080
   ```

## REST API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/products` | List all products (supports `?search=...&category=...`) |
| `GET` | `/api/products/{id}` | Get a product by ID |
| `POST` | `/api/products` | Create a new product |
| `PUT` | `/api/products/{id}` | Update an existing product |
| `DELETE` | `/api/products/{id}` | Delete a product |
| `GET` | `/api/products/low-stock?threshold=10` | Get low-stock products |
| `GET` | `/api/products/categories` | Get distinct product categories |

### Sample Request Body (`POST /api/products`)

```json
{
  "name": "Bluetooth Speaker",
  "sku": "ELEC-1003",
  "category": "Electronics",
  "quantity": 18,
  "price": 39.99,
  "description": "Portable waterproof speaker"
}
```

## License

This project is open source and available for learning and personal use.
