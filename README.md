# CampusChat

CampusChat is a university chat application with a Node.js/Express/MongoDB backend and a React frontend. Students can join interest rooms and chat in real time, while administrators manage rooms, moderators, and moderation logs.

## Requirements

Install the following before starting:

- Node.js 18 or later
- npm
- MongoDB Atlas account or a local MongoDB server

## 1. Configure the backend

Open PowerShell in the project folder:

```powershell
cd E:\xampp\htdocs\campuschat\backend
npm install
```

Create `backend/.env` from `backend/.env.example`. Set the following values with your own database connection and JWT secret:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string_here
JWT_SECRET=your_long_random_secret
```

If you use MongoDB Atlas, add your current public IP address to the Atlas project IP Access List before running the backend.

## 2. Create an administrator account

From the `backend` folder, run the seed script with your chosen administrator student ID and password:

```powershell
node scripts\seedAdmin.js <admin-student-id> <admin-password> "Campus Admin"
```

For example, replace the placeholder values with credentials you want to use for testing. Do not commit the `.env` file or real passwords.

## 3. Start the backend

Keep this terminal open:

```powershell
cd E:\xampp\htdocs\campuschat\backend
npm start
```

The API starts at `http://localhost:5000`.

## 4. Start the frontend

Open a second PowerShell terminal:

```powershell
cd E:\xampp\htdocs\campuschat\frontend
npm install
npm start
```

Open `http://localhost:3000` in your browser.

## 5. Test the application

- Go to `http://localhost:3000/admin/login` and sign in with the administrator account created by the seed script.
- Create one or more rooms from the admin area.
- Go to `http://localhost:3000/student/login` and use **Need an account? Register** to create student accounts.
- Sign in as a student, browse rooms, and send messages.
- Use a second student account in another browser or private window to check live messages, typing indicators, message replies, edits, and deletes.
- From the admin area, assign a student as a room moderator, then test message deletion and temporary mute controls.

## Run checks

Backend tests:

```powershell
cd E:\xampp\htdocs\campuschat\backend
npm test
```

Frontend production build:

```powershell
cd E:\xampp\htdocs\campuschat\frontend
$env:CI='true'
npm run build
```

## Troubleshooting

- **Backend cannot connect to MongoDB:** Check `MONGO_URI` and, for Atlas, confirm that your public IP is allowed in the IP Access List.
- **Frontend cannot reach the API:** Start the backend first and confirm that it is running on port 5000.
- **Port already in use:** Stop the existing Node.js process using that port, then start the application again.
