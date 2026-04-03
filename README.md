# Subham Prusty Films Fullstack Demo

This project converts the original static portfolio into a Node.js + MongoDB Atlas application with:

- A public website that loads categories, videos, and pricing from the database
- An admin panel at `/admin/` for CRUD on categories, videos, and pricing
- JWT-based admin login
- Media uploads for images and videos
- A 2 GB upload limit in the Node server so large 4K video files can be uploaded during the demo

## Setup

1. Copy `.env.example` to `.env`
2. Fill in:
   - `MONGODB_URI` with your MongoDB Atlas connection string
   - `JWT_SECRET`
   - `ADMIN_EMAIL`
   - `ADMIN_PASSWORD`
3. Install dependencies:

```bash
npm install
```

4. Start the app:

```bash
npm run dev
```

5. Open:
   - Website: `http://localhost:3000`
   - Admin: `http://localhost:3000/admin/`

## Deploy On Render + MongoDB Atlas

This app is a good fit for a `Render Web Service` connected to a free `MongoDB Atlas` cluster.

### 1. Create MongoDB Atlas

Create a free Atlas cluster, create a database user, and allow your app to connect from Render.

Set `MONGODB_URI` to your Atlas connection string.

### 2. Deploy to Render

Deploy this repository as a Node web service on Render.

- Build command: `npm install`
- Start command: `npm start`
- Health check path: `/api/health`

If you use the included `render.yaml`, Render can read the basic service setup automatically.

### 3. Set Render environment variables

Add these environment variables in the Render dashboard:

- `MONGODB_URI`
- `JWT_SECRET`
- `ADMIN_EMAIL`
- `ADMIN_PASSWORD`

`PORT` is provided by Render automatically.

### 4. Open the deployed app

- Website: `https://your-service.onrender.com`
- Admin: `https://your-service.onrender.com/admin/`

## Data Model

- `categories`: used for gallery filters and video organization
- `videos`: shown in featured work and the gallery
- `pricingplans`: used to build pricing tabs and package cards

## Upload Note

The app currently stores uploaded media on the Node server filesystem under `public/uploads/` and stores metadata in MongoDB Atlas.

That is enough for a local demo, but on Render the local filesystem should be treated as non-persistent for user uploads. Uploaded files can be lost during redeploys, restarts, or instance replacement.

For reliable hosting, move binary media storage to S3, Cloudinary, Backblaze, or another object store/CDN and keep MongoDB Atlas for metadata only.
