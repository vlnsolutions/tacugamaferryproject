
# Ticketing Management System — Detailed API Specs

## 🔐 Authentication
**POST `/api/auth/login`**
- **Request Body**:
  ```json
  { "email": "admin@ticketing.com", "password": "admin123" }
  ```
- **Response**:
  ```json
  { "status": "true", "message": "verified", "access token": "...", "is_new_user": "false" }
  ```

---

## 📦 Products (Ferry & Tacugama)
**GET `/api/[platform]/products`**
- **Response**:
  ```json
  {
    "ok": true,
    "products": [
      {
        "id": "prod-uuid",
        "name": "Adult Ticket",
        "sku": "FERRY-ADULT",
        "sellingPrice": 50.00,
        "qtyOnHand": 100
      }
    ]
  }
  ```

**POST `/api/[platform]/products`**
- **Request Body**:
  ```json
  {
    "name": "New Product",
    "sku": "SKU-123",
    "sellingPrice": 100.00,
    "unit": "ticket",
    "categoryId": "cat-uuid"
  }
  ```

---

## 💰 Sales (Ferry & Tacugama)
**GET `/api/[platform]/sales`**
- **Response**:
  ```json
  {
    "ok": true,
    "sales": [
      {
        "id": "sale-uuid",
        "saleNumber": "SAL-001",
        "customer": "John Doe",
        "total": 50.00,
        "items": 1,
        "soldAt": "2026-05-01..."
      }
    ]
  }
  ```

**POST `/api/[platform]/sales`**
- **Description**: Creates a sale, a booking, and issues tickets.
- **Request Body**:
  ```json
  {
    "customer": "Jane Doe",
    "paymentType": "cash",
    "items": [
      {
        "productId": "prod-uuid",
        "quantity": 2,
        "unitPrice": 50.00,
        "tripId": "trip-uuid" 
      }
    ]
  }
  ```

**PUT `/api/[platform]/sales`**
- **Description**: Partially updates an existing sale.
- **Request Body**:
  ```json
  {
    "id": "sale-uuid",
    "status": "completed",
    "customer": "Updated Name",
    "paymentType": "orange_money"
  }
  ```

---

## 🚢 Ferry Trips
**GET `/api/trips`**
- **Response**: List of scheduled trips with available capacity.
- **Query Params**: `?tenantId=ferry`

**POST `/api/trips`**
- **Request Body**:
  ```json
  {
    "vesselId": "vessel-uuid",
    "departureDate": "2026-05-10",
    "departureTime": "09:00:00",
    "capacity": 150
  }
  ```

---

## 🐒 Tacugama Visitors
**POST `/api/tacugama/visitors`**
- **Description**: Check-in a visitor.
- **Request Body**:
  ```json
  {
    "visitorName": "John Smith",
    "nationality": "British",
    "purpose": "Sightseeing",
    "entryTime": "2026-05-01T10:00:00Z"
  }
  ```

**PUT `/api/tacugama/visitors`**
- **Description**: Check-out a visitor.
- **Request Body**:
  ```json
  { "id": "visitor-entry-uuid" }
  ```
