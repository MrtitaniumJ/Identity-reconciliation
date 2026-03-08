# Identity Reconciliation - Bitespeed Backend Task

This project implements the Identity Reconciliation API for the Bitespeed backend task. It processes customer contact information (email and phone number) to link multiple orders and purchases to the same individual identity.

## Live API Endpoint

The service is currently deployed on Render.com and can be accessed at:

```
https://identity-reconciliation-g8l8.onrender.com/identify
```

*Note: The API accepts `POST` requests with a JSON payload.*

## Features

- **Primary Contact Creation**: Creates a new primary contact if no matching information exists.
- **Secondary Contact Linking**: Identifies existing users via matching emails or phone numbers and links new contact information as a secondary contact.
- **Cluster Merging**: Automatically detects when two previously independent primary contacts belong to the same person and merges them, converting the newer primary contact into a secondary contact linked to the oldest one.
- **Data Consolidation**: Returns a consolidated response containing the primary contact ID and all associated emails, phone numbers, and secondary contact IDs.

## Tech Stack

- **Backend**: Node.js with Express.js
- **Language**: TypeScript
- **Database**: PostgreSQL (hosted on Supabase)
- **ORM**: Prisma (v7 using Driver Adapters)

## Setup and Installation (Local Development)

### Prerequisites

- Node.js (v20+ recommended)
- A PostgreSQL database (e.g., Supabase, local Postgres)

### 1. Clone the repository

```bash
git clone https://github.com/MrtitaniumJ/Identity-reconciliation.git
cd Identity-reconciliation
```

### 2. Install dependencies

```bash
npm install
```

### 3. Environment Variables

Create a `.env` file in the root directory and add your PostgreSQL connection string:

```env
DATABASE_URL="postgresql://user:password@host:port/database?schema=public"
PORT=3000
```

### 4. Database Schema Setup

Apply the Prisma schema to your database:

```bash
npx prisma db push
# or
npx prisma migrate dev
```

### 5. Generate Prisma Client

```bash
npx prisma generate
```

### 6. Run the server

```bash
npm run dev
```

The server should now be running on `http://localhost:3000`.

## Example Usage

**POST** `/identify`

**Request Body (JSON):**

```json
{
  "email": "lorraine@hillvalley.edu",
  "phoneNumber": "123456"
}
```

**Expected Response (200 OK):**

```json
{
    "contact": {
        "primaryContactId": 1,
        "emails": [
            "lorraine@hillvalley.edu",
            "mcfly@hillvalley.edu",
            "george@hillvalley.edu"
        ],
        "phoneNumbers": [
            "123456",
            "789123"
        ],
        "secondaryContactIds": [
            2,
            3
        ]
    }
}
```
