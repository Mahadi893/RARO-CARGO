# RARO CARGO — E-Commerce & Cargo Tracking (Django + React)

Small university project: Django REST API + React (Vite) + Tailwind + SQLite + JWT.

## Run on Windows 11 (VS Code, PowerShell)

Requires Python 3.10+ and Node.js 18+.

**1. Backend** (terminal 1) — http://127.0.0.1:8000
```powershell
cd RARO-CARGO\backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
python manage.py migrate
python manage.py seed
python manage.py runserver
```
If PowerShell blocks activation, run once: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.

**2. Frontend** (terminal 2) — http://localhost:5173
```powershell
cd RARO-CARGO\frontend
npm install
npm run dev
```

## Demo accounts
Django usernames cannot contain spaces or parentheses, so the display names map to these logins:

| Display name | Username | Role |
|---|---|---|
| Fardin | `fardin` | Customer |
| Ratin | `ratin` | Customer |
| Fardin (Admin) | `fardin_admin` | Admin |

Password for all: `Raro@12345`. To change it, copy `.env.example` to `backend\.env`, set `DEMO_PASSWORD`, then run `python manage.py seed` again (it resets these three passwords). `seed` also prints a demo tracking ID.

## Features
- **Customer:** register/login, browse, search and filter products, product details, cart, checkout (COD), order history, shipment tracking.
- **Admin:** React dashboard at `/admin-dashboard` (stats, customers, order status, shipment updates). Products and categories: Django Admin at http://127.0.0.1:8000/admin/ (log in as `fardin_admin`).
- **Tracking:** each order gets a unique tracking ID (`RC` + 10 digits). Admin updates status, location, note, estimated delivery; customers see the full history at `/track`.
- Cancelling an order restores stock.

## API summary (`/api/`)
`products/`, `categories/` (read: public, write: admin) · `auth/login/`, `auth/register/`, `auth/me/` · `orders/` (GET own, POST place) · `track/<id>/` (public) · `admin/stats/`, `admin/customers/`, `admin/orders/<id>/status/`, `admin/shipments/<tracking_id>/`

## Payments
- **Cash on Delivery** works out of the box.
- **SSLCommerz sandbox** is optional (`backend/shop/payments.py`). It stays disabled and returns a clear error until credentials are set, and an order is only marked Paid after SSLCommerz's validation API confirms it. To enable:
  1. Create a free sandbox account at https://developer.sslcommerz.com/registration/ and get the Store ID and password.
  2. Put them in `backend\.env` as `SSLC_STORE_ID` and `SSLC_STORE_PASS` (see `.env.example`), then restart the backend.
  3. The sandbox must reach your callback URLs, so for a full round trip expose the backend with a tunnel (e.g. ngrok) and set `BACKEND_URL` to that address. This path is not tested without credentials.

## Structure
```
backend/  config/ (settings, urls)   shop/ (models, serializers, views, payments, admin, seed)
frontend/ src/ (App, pages, state, api)
```


## Shopping workflow
1. Open **Products** and choose a product.
2. Select **Add to cart**. The cart count is shown in the navigation bar.
3. Open **Shopping Cart** to change quantities, remove items, or continue shopping.
4. Select **Proceed to Checkout**. Sign in or register if prompted.
5. Enter delivery details and place the order using Cash on Delivery.
6. Open **My Orders** to see the order and its tracking number; use **Track shipment** for updates.

The cart is saved in the browser's local storage, so it remains available after a page refresh in the same browser.
