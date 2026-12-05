# PMS - Product Management System

Spring Boot REST API + Bootstrap 5 / Vanilla JS dashboard for the
**Product Management System** mini project (`/api/v1/products`).

| Layer | Technology |
|---|---|
| Presentation | HTML5, Bootstrap 5, Vanilla JS (`fetch`) in `src/main/resources/static/` |
| REST | `@RestController` -> `@Service` -> `JpaRepository` -> MySQL table `Products` |
| Database | MySQL (default) - PostgreSQL and H2 also supported |

## 1. Run on your laptop

**Needs:** JDK 17+, Maven 3.9+ (or IntelliJ/Eclipse/VS Code with Maven support).

### Option A - MySQL (use this for your lab submission)
1. Start MySQL and make sure the user/password in `src/main/resources/application.properties` match yours
   (defaults: `root` / `root`, database `pms_db` is created automatically).
2. Run:
   ```
   mvn spring-boot:run
   ```
3. Open http://localhost:8080

### Option B - no database installed (quick demo)
```
mvn spring-boot:run -Dspring-boot.run.profiles=h2
```
Data lives in memory and is lost on restart.

### Option C - Docker (app + MySQL in one command)
```
docker compose up --build
```

On first start, 12 sample products are inserted (turn off with `SEED_DATA=false`).

## 2. Database table (from the specification)

| Column | Type |
|---|---|
| ProductID | INT, PRIMARY KEY, AUTO_INCREMENT |
| ProductName | VARCHAR(100), NOT NULL |
| Category | VARCHAR(50), NOT NULL |
| Price | DECIMAL(10,2), NOT NULL |
| Quantity | INT, NOT NULL |

Hibernate creates it automatically (`ddl-auto=update`); `database/schema.sql` is there if you prefer to create it by hand.

## 3. REST API

| Operation | Method & path | Input | Output | Status |
|---|---|---|---|---|
| ProductAdd | `POST /api/v1/products` | JSON body | ProductDTO | 201 |
| ProductDisplay | `GET /api/v1/products` | - | List<ProductDTO> | 200 |
| ProductGetById | `GET /api/v1/products/{productId}` | path | ProductDTO | 200 / 404 |
| ProductUpdate | `PUT /api/v1/products/{productId}` | path + JSON | ProductDTO | 200 / 404 |
| ProductDelete | `DELETE /api/v1/products/{productId}` | path | - | 204 / 404 |
| Rep: Price | `GET /api/v1/products/reports/price?minPrice=1000` | query | List<ProductDTO> | 200 |
| Rep: Category | `GET /api/v1/products/reports/category?category=Electronics` | query | List<ProductDTO> | 200 |
| Rep: TopStock | `GET /api/v1/products/reports/top-stock?limit=5` | query | List<ProductDTO> | 200 |
| Extra: Summary | `GET /api/v1/products/reports/summary` | - | totals + per-category stats (dashboard) | 200 |

Invalid input returns **400** with JSON like
`{"status":400,"message":"Validation failed...","fieldErrors":{"price":"Price must be greater than 0.00"}}`.

Sample request:
```
curl -X POST http://localhost:8080/api/v1/products -H "Content-Type: application/json" \
  -d '{"productName":"Gaming Mouse","category":"Accessories","price":1299.00,"quantity":40}'
```

**Business rules:** Price > 0.00, Quantity >= 0, non-blank name and category, low-stock = quantity below 10
(`LOW_STOCK_THRESHOLD`), out-of-stock = 0. These are enforced in the DTO, the entity and the service layer.

Note: the spec lists `findTopNByOrderByQuantityDesc(Pageable)`. It is declared with an explicit `@Query`
in `ProductRepository` so the name matches the spec and still works with `PageRequest.of(0, limit)`.

## 4. UI pages

| Sidebar item | What it does | API used |
|---|---|---|
| Dashboard | Stat cards, Stock by Category chart, Stock Status donut, Your Products, Top Stock | `GET /products`, `/reports/summary`, `/reports/top-stock` |
| Products | Table with search, sorting, pagination, price / category / top-stock filters, Edit and Delete buttons | `GET /products`, `/reports/*` |
| Add Product | Form with validation (server errors are shown under the field) | `POST /products` |
| Update Product | Choose a product, its details are filled in, edit and save | `PUT /products/{id}` |
| Delete Product | Choose a product, check its details, confirm and delete | `DELETE /products/{id}` |
| Reports | Price report, Category report, Top stock report, category breakdown, CSV export | `GET /products/reports/*` |

The Edit / Delete buttons on the Products table and on the dashboard cards open the Update / Delete pages with that product already selected.

## 5. Deploy it (pick one)

Environment variables the app reads:

| Variable | Meaning |
|---|---|
| `PORT` | Set automatically by most hosts |
| `DB_URL` | JDBC URL, e.g. `jdbc:mysql://host:3306/dbname?useSSL=false&allowPublicKeyRetrieval=true` |
| `DB_USERNAME`, `DB_PASSWORD` | Database login |
| `SEED_DATA` | `false` to skip sample data |

### Railway (easiest with MySQL)
1. Upload the files of this project to a GitHub repository so that `Dockerfile`, `pom.xml`, `railway.toml` and the
   `src` folder are at the **top level** of the repo (not inside another folder).
   If they are inside a folder, set Railway -> service -> Settings -> Source -> **Root Directory** to that folder name.
2. Railway -> New Project -> Deploy from GitHub repo. `railway.toml` makes it build with the `Dockerfile`.
3. In the same project: New -> Database -> MySQL.
4. In your app service -> Variables:
   ```
   DB_URL      = jdbc:mysql://${{MySQL.MYSQLHOST}}:${{MySQL.MYSQLPORT}}/${{MySQL.MYSQLDATABASE}}?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC
   DB_USERNAME = ${{MySQL.MYSQLUSER}}
   DB_PASSWORD = ${{MySQL.MYSQLPASSWORD}}
   ```
   (If your MySQL service has a different name, replace `MySQL` in the references.)
5. Settings -> Networking -> Generate Domain. Open the link.

### Render (with PostgreSQL)
1. Create a **PostgreSQL** database on Render; copy host, database, user and password.
2. New -> Web Service -> your GitHub repo -> Runtime: **Docker**.
3. Environment variables:
   ```
   DB_URL      = jdbc:postgresql://<host>:5432/<database>
   DB_USERNAME = <user>
   DB_PASSWORD = <password>
   ```
   Use the JDBC format above - Render's `postgres://...` URL will not work directly.
4. Health check path: `/actuator/health`.

Free tiers change often (sleep after inactivity, database expiry) - check the current limits before your demo.

### Any VPS / college server
Copy the project, run `docker compose up -d --build`, then open port 8080.

## 6. For your lab report

- Screenshots: dashboard, products table, add page, update page, delete page, filter by category, each report,
  and the MySQL output (`SELECT * FROM Products;` - more queries are listed in `database/schema.sql`).
- API proof: Postman or `curl` screenshots showing 201, 400, 404 and 204.
- Tests: `mvn test` runs `ProductApiTests` against in-memory H2.
- Git: commit in small steps, for example "Add entity and repository", "Add service validations",
  "Add REST controller and reports", "Add dashboard UI", "Add Dockerfile and README".
