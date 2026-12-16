# 🌍 International Buyer Finder

**Discover. Connect. Manage. Grow Globally.**

International Buyer Finder is a web-based platform designed to help businesses discover potential international buyers, manage buyer information, track business opportunities, and export buyer records.

The application provides a centralized dashboard, buyer discovery tools, authentication, and buyer pipeline management to simplify international business development.

## 🚀 Features

### 1. Dashboard
- View buyer statistics and analytics.
- Monitor buyer records and countries.
- Track recent buyer activity.
- Get an overview of your buyer pipeline.

### 2. Find International Buyers
- Search for potential buyers by product or industry.
- Filter buyers by country, company, and location.
- Browse discovery results.
- Save interesting buyers to your pipeline.

### 3. Buyer Management
- Add new buyer records.
- View buyer details.
- Edit existing buyer information.
- Delete buyer records.
- Organize buyers by status and source.

### 4. Authentication and Security
- User registration and login.
- JWT-based authentication.
- Protected application features.
- Secure password hashing.
- User-specific buyer data.
- Logout functionality.

### 5. Export Buyer Data
- Export buyer information to CSV.
- Export buyer information to Excel.
- Organize and download buyer records.

## 🛠️ Technologies Used

| Technology | Purpose |
|---|---|
| React.js | Frontend user interface |
| Vite | Frontend build tool |
| Tailwind CSS | Styling and responsive design |
| Node.js | Backend runtime |
| Express.js | Backend API |
| MongoDB | Database |
| Mongoose | Database modeling |
| JWT | Authentication |
| bcryptjs | Password hashing |
| Helmet | Security headers |
| Express Rate Limit | API rate limiting |
| Vercel | Frontend deployment |
| Render | Backend deployment |
| MongoDB Atlas | Cloud database hosting |

## 📁 Project Structure

```text
international-buyer-finder/
│
├── client/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── services/
│   │   └── utils/
│   ├── .env.example
│   ├── package.json
│   └── vercel.json
│
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   └── services/
│   ├── .env.example
│   └── package.json
│
└── README.md
```

## 💻 Installation and Setup

### Prerequisites

Install the following before running the project:

- Node.js (LTS version recommended)
- npm
- MongoDB local installation or MongoDB Atlas account
- Git

### Step 1: Clone the Repository

```bash
git clone https://github.com/Shubham-web-ai/international-buyer-finder.git
```

Navigate into the project:

```bash
cd international-buyer-finder
```

### Step 2: Install Backend Dependencies

```bash
cd server
npm install
```

Create a `.env` file inside the `server` folder.

Configure the following variables:

```env
PORT=5000
NODE_ENV=development

MONGO_URI=mongodb://127.0.0.1:27017/buyer_finder

JWT_SECRET=your_secure_random_secret
JWT_EXPIRES_IN=7d

CLIENT_URL=http://localhost:5173

ALLOW_REGISTRATION=true

BUYER_DATA_PROVIDER=sample
```

For MongoDB Atlas, replace the local MongoDB URI with your Atlas connection string.

### Step 3: Start the Backend

From the `server` directory:

```bash
npm run dev
```

The backend will run at:

```text
http://localhost:5000
```

### Step 4: Install Frontend Dependencies

Open another terminal:

```bash
cd client
npm install
```

Create a `.env` file inside the `client` folder:

```env
VITE_API_URL=http://localhost:5000/api
```

### Step 5: Start the Frontend

From the `client` directory:

```bash
npm run dev
```

Open the application:

```text
http://localhost:5173
```

## 🔐 Environment Variables

### Backend (`server/.env`)

| Variable | Description |
|---|---|
| PORT | Backend server port |
| NODE_ENV | Application environment |
| MONGO_URI | MongoDB connection string |
| JWT_SECRET | Secret used for JWT authentication |
| JWT_EXPIRES_IN | JWT expiration duration |
| CLIENT_URL | Allowed frontend origin |
| ALLOW_REGISTRATION | Controls user registration |
| BUYER_DATA_PROVIDER | Buyer discovery provider |

### Frontend (`client/.env`)

| Variable | Description |
|---|---|
| VITE_API_URL | Backend API base URL |

**Security Note:** Never upload `.env` files, database credentials, JWT secrets, or private API keys to GitHub.

## 🌐 Deployment

The project can be deployed using the following services:

| Component | Hosting |
|---|---|
| Frontend | Vercel |
| Backend | Render |
| Database | MongoDB Atlas |

### Frontend Deployment (Vercel)

1. Import the GitHub repository into Vercel.
2. Set the Root Directory to `client`.
3. Select Vite as the framework.
4. Set the build command to `npm run build`.
5. Set the output directory to `dist`.
6. Add the environment variable:

```env
VITE_API_URL=https://your-backend-url.onrender.com/api
```

7. Deploy the project.

### Backend Deployment (Render)

1. Create a new Web Service.
2. Connect your GitHub repository.
3. Set the Root Directory to `server`.
4. Set the Build Command:

```bash
npm install
```

5. Set the Start Command:

```bash
npm start
```

6. Configure the required backend environment variables.
7. Set `CLIENT_URL` to your deployed Vercel frontend origin.
8. Deploy the backend.

### Database Setup (MongoDB Atlas)

1. Create a MongoDB Atlas account.
2. Create a database cluster.
3. Create a database user.
4. Configure network access.
5. Copy your MongoDB connection string.
6. Add it as `MONGO_URI` in Render environment variables.

## 🔒 Security Practices

- Passwords are hashed before storage.
- JWT authentication protects private endpoints.
- CORS restricts permitted frontend origins.
- Helmet helps secure HTTP headers.
- Rate limiting helps prevent excessive API requests.
- Environment variables protect sensitive configuration.
- Buyer records should be isolated by authenticated user.

## 📊 Buyer Information

Buyer records can include:

- Company name
- Contact person
- Country
- City
- Website
- Industry
- Email address
- Phone number
- Buyer status
- Source
- Notes

## 🔮 Future Improvements

- Advanced buyer search and filtering.
- Integration with external buyer data providers.
- Automated buyer recommendations.
- More detailed analytics and reporting.
- Improved CRM and follow-up management.
- Additional export formats.

## 👨‍💻 Author

**Shubham Gupta**

GitHub: [@Shubham-web-ai](https://github.com/Shubham-web-ai)

## 📄 License

This project is available for educational and development purposes. Add an appropriate open-source license before permitting reuse and redistribution.

---

**International Buyer Finder — Helping businesses discover opportunities across borders.** 🌍
