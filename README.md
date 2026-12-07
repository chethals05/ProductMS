# ProductMS 
# Product Management System REST API

## 1. Project Overview

The **Product Management System REST API** is a Java Spring Boot application designed to manage product inventory efficiently.

The application allows administrators to add, view, update, delete, and search products. It also provides reports based on minimum product price, product category, and top-stock products.

The frontend is developed using HTML5, CSS3, Bootstrap 5, and Vanilla JavaScript. The backend uses Spring Boot REST APIs, Spring Data JPA, and MySQL for database management.

## 2. Project Objectives

- Develop a RESTful web application using Spring Boot.
- Perform CRUD operations on product records.
- Store product information in a MySQL database.
- Implement layered architecture.
- Provide product filtering and reporting features.
- Create a responsive and user-friendly dashboard.
- Integrate frontend and backend using JavaScript Fetch API.
- Maintain project source code using Git and GitHub.

## 3. Technologies Used

| Technology | Purpose |
|---|---|
| Java 17 | Backend programming |
| Spring Boot 3.5.0 | REST API development |
| Spring Web | REST controllers |
| Spring Data JPA | Database operations |
| Hibernate | ORM |
| MySQL 8+ | Relational database |
| Maven | Dependency management |
| HTML5 | Frontend structure |
| CSS3 | Styling |
| Bootstrap 5 | Responsive interface |
| JavaScript | Frontend functionality |
| Git & GitHub | Version control |
| Spring Tools for Eclipse | Development environment |

## 4. System Architecture

The project follows a four-layer architecture.

### Layer 1: Presentation Layer

**ProductController**
- Handles HTTP requests.
- Provides REST API endpoints.
- Returns JSON responses.
- Manages HTTP status codes.

### Layer 2: Business Logic Layer

**ProductService and ProductServiceImpl**
- Implements business logic.
- Validates product information.
- Handles product creation and updates.
- Implements price, category, and stock reports.

### Layer 3: Persistence Layer

**ProductRepository**
- Extends JpaRepository.
- Performs database operations.
- Implements custom filtering methods.

### Layer 4: Database Layer

**MySQL Database**
- Stores product information.
- Maintains product records.
- Uses an auto-increment primary key.

**Architecture Flow:**

`Controller → Service → Repository → MySQL Database`

## 5. Database Design

**Database Name:** `product_management_db`

**Table Name:** `Products`

| Column | Data Type | Description |
|---|---|---|
| ProductID | INT | Primary Key, Auto Increment |
| ProductName | VARCHAR(100) | Product name |
| Category | VARCHAR(50) | Product category |
| Price | DECIMAL(10,2) | Product price |
| Quantity | INT | Available stock |

### SQL Database Creation

```sql
CREATE DATABASE product_management_db;
```

The application uses Spring Data JPA to create or update the Products table.

## 6. Main Features

### Product Management (CRUD)

- Add new products.
- View all products.
- View individual product details.
- Update existing products.
- Delete products.

### Product Reports

1. **Minimum Price Report:** Displays products whose price is greater than or equal to the specified minimum price.
2. **Category Report:** Displays products belonging to a selected category.
3. **Top Stock Report:** Displays products with the highest available stock.

### Dashboard

- Total products overview.
- Category distribution.
- Product inventory table.
- Low-stock indicators.
- Product search.
- Add, edit, view, and delete actions.

## 7. REST API Endpoints

**Base URL:** `http://localhost:8080/api/v1/products`

| HTTP Method | Endpoint | Description |
|---|---|---|
| POST | `/api/v1/products` | Add product |
| GET | `/api/v1/products` | Get all products |
| GET | `/api/v1/products/{productId}` | Get product by ID |
| PUT | `/api/v1/products/{productId}` | Update product |
| DELETE | `/api/v1/products/{productId}` | Delete product |
| GET | `/api/v1/products/reports/price?minPrice=100` | Filter by minimum price |
| GET | `/api/v1/products/reports/category?category=Electronics` | Filter by category |
| GET | `/api/v1/products/reports/top-stock?limit=5` | Get top-stock products |

### Sample JSON Request

```json
{
  "productName": "Wireless Earbuds",
  "category": "Electronics",
  "price": 2499.00,
  "quantity": 50
}
```

## 8. Validation and Error Handling

The application implements the following validations:

- Product name must not be empty.
- Category must not be empty.
- Price must be greater than 0.
- Quantity must be greater than or equal to 0.
- Invalid product IDs return a 404 Not Found response.
- Invalid input returns a 400 Bad Request response.

### HTTP Status Codes

| Status Code | Description |
|---|---|
| 200 | OK |
| 201 | Created |
| 204 | No Content |
| 400 | Bad Request |
| 404 | Not Found |

## 9. Project Folder Structure

```text
product-management-system/
│
├── src/
│   └── main/
│       ├── java/
│       │   └── com/example/productmanagement/
│       │       ├── controller/
│       │       │   └── ProductController.java
│       │       ├── service/
│       │       │   ├── ProductService.java
│       │       │   └── ProductServiceImpl.java
│       │       ├── repository/
│       │       │   └── ProductRepository.java
│       │       ├── entity/
│       │       │   └── Product.java
│       │       ├── dto/
│       │       │   └── ProductDTO.java
│       │       ├── exception/
│       │       │   ├── GlobalExceptionHandler.java
│       │       │   └── ResourceNotFoundException.java
│       │       └── ProductManagementApplication.java
│       │
│       └── resources/
│           ├── application.properties
│           └── static/
│               ├── index.html
│               ├── css/
│               │   └── style.css
│               └── js/
│                   └── app.js
│
├── database/
│   └── schema.sql
│
├── API-TESTING.md
├── README.md
├── .gitignore
└── pom.xml
```

## 10. API Testing

The REST API can be tested using Postman.

The following operations can be tested:

1. POST – Add a new product.
2. GET – Display all products.
3. GET – Retrieve a product using its ID.
4. PUT – Update product details.
5. DELETE – Delete a product.
6. GET – Filter products by minimum price.
7. GET – Filter products by category.
8. GET – Retrieve top-stock products.

Refer to `API-TESTING.md` for additional testing instructions.

## 11. GitHub Repository

The project source code is maintained using Git and GitHub.

GitHub repository: [`https://github.com/YOUR-USERNAME/product-management-system`](https://github.com/chethals05/ProductManagementSystem)

Deploy Link :https://productms-production.up.railway.app

## 12. Expected Outcome

The final application provides a responsive product management dashboard connected to a Spring Boot REST API and MySQL database.

It enables administrators to manage inventory records, perform CRUD operations, and generate reports based on product price, category, and stock quantity.

The project demonstrates practical implementation of Java Spring Boot, REST API development, Spring Data JPA, MySQL database integration, frontend-backend communication, and GitHub version control.

## 13. Conclusion

The Product Management System REST API provides an organized approach to product inventory management.

This mini-project demonstrates the use of layered architecture, RESTful services, database persistence, input validation, and responsive frontend development.

It also provides practical experience in developing and maintaining a full-stack Java application using Spring Boot and MySQL


HOME PAGE
<img width="1836" height="1090" alt="image" src="https://github.com/user-attachments/assets/c1be024f-b680-4d0e-b00a-02f1ff15215e" />

ViewProducts
<img width="1836" height="1082" alt="ViewProducts" src="https://github.com/user-attachments/assets/8afb292b-428f-448d-a4bc-1710f3a04d7b" />

AddProducts
<img width="1852" height="1085" alt="AddProducts" src="https://github.com/user-attachments/assets/ddcf550f-c24b-407f-9572-54c56dab3c19" />

UpdateProducts
<img width="1852" height="1082" alt="UpdateProducts" src="https://github.com/user-attachments/assets/a949ab8e-4b99-4545-a38a-e608ceb36999" />

DeleteProducts
<img width="1850" height="1085" alt="DeleteProducts" src="https://github.com/user-attachments/assets/49b01d5a-3323-437a-8d86-e5b526079370" />

Report
<img width="1847" height="1081" alt="Report" src="https://github.com/user-attachments/assets/a85acaf7-6bb7-406a-9ee2-1d4314634256" />

