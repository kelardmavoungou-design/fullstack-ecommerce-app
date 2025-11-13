# Fullstack Ecommerce App

A comprehensive e-commerce marketplace with integrated delivery system, advanced admin dashboard, and real-time notifications.

## 🚀 Features

### 👥 Users
- **Buyers**: Browse, purchase, and track orders
- **Sellers**: Manage shops, products, and orders
- **Delivery Personnel**: Pickup and delivery with GPS tracking
- **Administrators**: Complete platform management

### 📦 Delivery Management
- **Automatic assignment** of delivery personnel to orders
- **Multi-product collection** with real-time progress
- **Real-time GPS tracking**
- **QR code validation** at delivery
- **Admin dashboard** for mission management

### 🔔 Real-time Notifications
- **WebSocket** for instant communications
- **Admin notifications** when delivery personnel collect products
- **Alerts** for delivery status changes
- **Live dashboard updates**

### 💳 Payments
- **MTN Mobile Money** and **Airtel Money**
- **Direct transfers** seller ↔ buyer
- **Secure withdrawals** to bank accounts
- **Automated system commissions**

### 📊 Admin Dashboard
- **Real-time platform statistics**
- **User and shop management**
- **Advertising campaign validation**
- **Dispute resolution**
- **Delivery assignment** to delivery personnel

## 🛠️ Technologies

### Backend
- **Node.js** with Express.js
- **Prisma ORM** with MySQL
- **Socket.io** for WebSocket
- **JWT** for authentication
- **Multer** for file uploads

### Frontend
- **React** with TypeScript
- **Vite** for build
- **Tailwind CSS** for styling
- **React Router** for navigation
- **Leaflet** for maps

### Database
- **MySQL** with Prisma
- **Redis** for caching (optional)

## 📁 Project Structure

```
fullstack-ecommerce-app/
├── backend/                 # Node.js API
│   ├── controllers/         # Business logic
│   ├── routes/             # API routes
│   ├── services/           # Business services
│   ├── middleware/         # Express middleware
│   ├── prisma/             # Database schema
│   └── uploads/            # Uploaded files
├── frontend/               # React application
│   ├── src/
│   │   ├── components/     # React components
│   │   ├── hooks/         # Custom hooks
│   │   ├── services/      # API services
│   │   └── utils/         # Utilities
│   └── build/             # Production build
└── database/              # SQL scripts
```

## 🚀 Installation

### Prerequisites
- Node.js 18+
- MySQL 8.0+
- Git

### Backend
```bash
cd backend
npm install
cp .env.example .env
# Configure environment variables
npm run prisma:generate
npm run prisma:migrate
npm start
```

### Frontend
```bash
cd frontend
npm install
cp .env.example .env
# Configure environment variables
npm run dev
```

## 🔧 Configuration

### Backend Environment Variables
```env
DATABASE_URL="mysql://user:password@localhost:3306/sombago"
JWT_SECRET="your-secret-key"
FRONTEND_URL="http://localhost:5173"
MTN_API_KEY="your-mtn-api-key"
MTN_API_SECRET="your-mtn-api-secret"
```

### Frontend Environment Variables
```env
VITE_API_URL="http://localhost:4000"
VITE_FRONTEND_URL="http://localhost:5173"
```

## 📊 API Endpoints

### Authentication
- `POST /api/auth/login` - Login
- `POST /api/auth/register` - Register
- `POST /api/auth/verify-otp` - OTP verification

### Administration
- `GET /api/admin/dashboard` - Dashboard statistics
- `GET /api/admin/deliveries` - Delivery list
- `PUT /api/admin/deliveries/:id/assign` - Assign delivery
- `GET /api/admin/delivery-personnel` - Delivery personnel list

### Deliveries
- `GET /api/delivery/assigned` - Assigned deliveries
- `PUT /api/delivery/status` - Update status

## 🎯 Usage

### For Admins
1. Login with superadmin account
2. Access admin dashboard
3. "Deliveries" tab to manage missions
4. Receive real-time notifications of collections

### For Delivery Personnel
1. Login with delivery account
2. View assigned deliveries
3. Collect products in order
4. Scan QR code at delivery

### For Sellers
1. Create a shop
2. Add products
3. Manage orders
4. Receive payments automatically

## 🤝 Contributing

1. Fork the project
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 📧 Contact

**Kelard Mavoungou** - kelardmavoungou@gmail.com

Project Link: [https://github.com/kelardmavoungou-design/fullstack-ecommerce-app](https://github.com/kelardmavoungou-design/fullstack-ecommerce-app)