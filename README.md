<p align="center">
  <img src="assets/banner.png" alt="StandupTracker Banner" width="100%">
</p>

# 🚀 StandupTracker

A premium, high-performance daily standup and task management application designed for modern engineering teams. 

StandupTracker helps teams stay synchronized, track velocity, and unblock each other through professional daily summaries and real-time task collaborative boards.

---

## 📑 Table of Contents
- [✨ Core Features](#-core-features)
- [🛠️ Technology Stack](#️-technology-stack)
- [🏗️ System Architecture](#-system-architecture)
- [🚦 Getting Started](#-getting-started)
- [🚀 Performance & Security](#-performance--security)
- [🎨 Human-Crafted Design](#-human-crafted-design)
- [📄 License](#-license)

---

## ✨ Core Features

- **🚀 Professional Standups**: Structured daily reporting with mood tracking and task linking.
- **📋 Kanban Boards**: Real-time task management with priority levels and sprint sorting.
- **📊 Advanced Analytics**: Detailed insights into team velocity, blocker frequency, and submission streaks.
- **🔔 Real-time Updates**: Live synchronization using Socket.io for instantaneous team updates.
- **🛡️ Secure Auth**: JWT-based authentication with high-entropy secrets and rate-limiting.
- **🎨 Premium UI**: A human-crafted design language using Lucide icons and a sophisticated dark/glassmorphic aesthetic.

## 🛠️ Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React, Vite, Lucide Icons, Chart.js, React Hot Toast |
| **Backend** | Node.js, Express, Socket.io |
| **Database** | MongoDB (Mongoose) |
| **Styling** | Vanilla CSS (Modern Design Tokens, Glassmorphism) |

## 🏗️ System Architecture

StandupTracker is built on a decoupled MERN architecture designed for low-latency synchronization. For a deep dive into the implementation details, please refer to our **[Architecture Documentation](ARCHITECTURE.md)**.

## 🚦 Getting Started

### Prerequisites

- Node.js (v18+)
- MongoDB Atlas account

### 🏗️ Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/Arjun-coder-ops/standup-tracker.git
   cd standup-tracker
   ```

2. **Frontend Setup**
   ```bash
   cd client
   npm install
   ```

3. **Backend Setup**
   ```bash
   cd server
   npm install
   ```

4. **Environment Configuration**
   Create a `.env` file in the `server` directory:
   ```env
   MONGODB_URI=your_mongodb_connection_string
   JWT_SECRET=your_secure_jwt_secret
   CLIENT_URL=http://localhost:5173
   PORT=5000
   ```

### 🚀 Running the App

1. **Start the Backend**
   ```bash
   cd server
   npm run dev
   ```

2. **Start the Frontend**
   ```bash
   cd client
   npm run dev
   ```

## 🚀 Performance & Security

- **Optimistic UI**: Experience near-zero latency with frontend updates that sync in the background.
- **Rate Limiting**: Protection against brute-force attacks on authentication endpoints.
- **Input Sanitization**: Multi-layer defense against XSS and injection attacks.
- **Aggregated Queries**: Optimized MongoDB pipelines for lightning-fast analytics generation.

## 🎨 Human-Crafted Design

This application was designed with a focus on **visual excellence** and **user experience**. 
- Modern typography (Inter)
- Custom SVG branding and professional Lucide icon system
- Sophisticated dark mode with glassmorphic accents
- Responsive layouts tested across multiple device breakpoints

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

*Crafted with ❤️ for streamlined team collaboration.*
