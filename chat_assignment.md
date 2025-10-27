# Coding Assignment: Real-Time Chat App with AI Bot

**Duration:** 4 hours  
**AI Tools:** Allowed (must cite what tools were used in README.md)

---

## Overview

Build a real-time chat server with an AI auto-reply bot. The system must support:
- One-on-one messaging between users
- Real-time communication over WebSockets
- Persistent chat history
- A simple AI-powered auto-reply bot user

---

## Sample Requirements (No need to adhere to this)

### REST Messaging API

Build the following endpoints:

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/register` | Register a new user |
| POST | `/send` | Send a message from one user to another |
| GET | `/history?user1=A&user2=B` | Get chat history between A and B |
| GET | `/users` | Get list of registered users |

**Data Models:**

```json
User: { "id": "string", "username": "string" }
Message: { "id": "string", "from_user": "string", "to_user": "string", "text": "string", "timestamp": number }


## Notes:
- It is open ended and feel free to make any assumptions. We are looking for your creativity, understanding, and execution abilities. 
- Write a usable client to show the demo
- Feel free to use any AI coding assistants
- Explain your assumptions, architecture, and do a code review when we meet live. 
- You have 4 hours to complete this assignment.  
- Working in local Docker containers is perfectly fine. (no need to use AWS)
- If you have time left, add any relevant bonus features in the AI bot.

Excited to see what you build!
