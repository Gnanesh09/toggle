\# Community Hero AI



<div align="center">



\## AI-Powered Hyperlocal Civic Intelligence Platform



Transforming civic issue reporting into a collaborative, AI-driven community ecosystem using Google Gemini, LangGraph, Firebase, and Mapbox.



!\[License](https://img.shields.io/badge/license-MIT-blue.svg)

!\[TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue)

!\[React](https://img.shields.io/badge/React-19-61DAFB)

!\[Firebase](https://img.shields.io/badge/Firebase-Firestore-orange)

!\[Gemini](https://img.shields.io/badge/Google-Gemini\_2.5-4285F4)

!\[LangGraph](https://img.shields.io/badge/LangGraph-Agentic\_AI-success)



</div>



\---



\# Overview



Community Hero AI is an AI-powered hyperlocal civic intelligence platform that enables citizens, communities, and municipal authorities to collaboratively identify, verify, prioritize, track, and resolve public infrastructure issues.



Unlike traditional complaint systems, Community Hero AI introduces a \*\*multi-agent AI architecture\*\* that continuously monitors the complete lifecycle of every civic issue—from reporting to community-verified resolution.



The platform combines:



\- Artificial Intelligence

\- Geospatial Intelligence

\- Community Participation

\- Real-Time Collaboration

\- Gamification

\- Autonomous Multi-Agent Workflows



into one intelligent civic platform.



\---



\# Problem Statement



Communities frequently encounter civic issues such as:



\- Potholes

\- Water Leakages

\- Broken Streetlights

\- Garbage Overflow

\- Drainage Problems

\- Public Safety Hazards

\- Damaged Infrastructure



Existing reporting systems suffer from:



\- Poor transparency

\- No community participation

\- Lack of accountability

\- Manual workflows

\- No AI assistance

\- No intelligent prioritization



Community Hero AI solves these challenges through autonomous AI orchestration and community collaboration.



\---



\# Key Features



\## AI-Powered Issue Reporting



\- Image-based reporting

\- Video support

\- Voice support

\- GPS-enabled reporting

\- Automatic AI classification

\- Severity estimation

\- Risk analysis

\- Department recommendation



\---



\## Live Interactive Map



\- Full-screen Mapbox experience

\- Live GPS location

\- Nearby issues within configurable radius

\- Dynamic marker clustering

\- Heatmaps

\- Category filters

\- Community hotspots

\- Real-time updates



\---



\## Hyperlocal Communities



Communities are automatically created using Mapbox Reverse Geocoding.



No manual setup required.



Every community has:



\- Community Feed

\- Health Score

\- Leaderboards

\- Analytics

\- AI Insights

\- Challenges

\- Events



\---



\## Community Verification



Nearby users validate reported issues.



Supports:



\- Verification

\- Rejection

\- Additional evidence

\- Trust scoring

\- Community confidence



\---



\## AI Resolution Validation



When authorities mark an issue as resolved:



Community Hero AI automatically:



\- Notifies nearby users

\- Requests verification

\- Compares before/after images

\- Uses Gemini Vision

\- Reopens false resolutions

\- Escalates unresolved issues



\---



\## Multi-Agent AI



Powered by LangGraph.



Implemented Agents:



\- Vision Analysis Agent

\- Location Intelligence Agent

\- Duplicate Detection Agent

\- Community Verification Agent

\- Impact Intelligence Agent

\- Department Routing Agent

\- SLA Monitoring Agent

\- Escalation Agent

\- Resolution Validation Agent

\- Community Health Agent

\- Gamification Agent

\- Notification Agent

\- Analytics Agent

\- Community Insight Agent



\---



\## Intelligent Workflow



Citizen Report



↓



AI Analysis



↓



Duplicate Detection



↓



Community Verification



↓



Impact Assessment



↓



Department Assignment



↓



SLA Monitoring



↓



Officer Resolution



↓



Community Resolution Verification



↓



AI Validation



↓



Issue Closed / Reopened



\---



\## Gamification



\- XP System

\- Daily Streaks

\- Levels

\- Badges

\- Community Challenges

\- Area Rankings

\- Global Leaderboards



\---



\## Admin Command Center



\- Live Issue Dashboard

\- AI Monitoring

\- Heatmaps

\- Community Analytics

\- Officer Performance

\- Department Analytics

\- SLA Tracking

\- Escalation Monitoring

\- AI Insights



\---



\# Technology Stack



\## Frontend



\- React

\- Vite

\- TypeScript

\- Tailwind CSS

\- Zustand

\- Framer Motion

\- Recharts



\## Backend



\- Node.js

\- Express.js

\- WebSockets



\## Database



\- Firebase Firestore



\## Authentication



\- Firebase Authentication



\## Storage



\- ImageKit



\## Maps



\- Mapbox

\- Mapbox Reverse Geocoding



\## AI



\- Google Gemini 2.5 Flash

\- Google Gen AI SDK

\- LangGraph

\- LangChain TypeScript



\---



\# Google Technologies Used



\- Google Gemini 2.5 Flash

\- Google Gen AI SDK

\- Firebase Authentication

\- Firebase Firestore

\- Google Cloud



\---



\# System Architecture



```text

&#x20;                   Citizens

&#x20;                       │

&#x20;                       ▼

&#x20;             Community Hero Web App

&#x20;                       │

&#x20;       ┌───────────────┼────────────────┐

&#x20;       ▼               ▼                ▼

&#x20;    Firebase        Mapbox          ImageKit

&#x20;       │               │                │

&#x20;       ▼               ▼                ▼

&#x20;                 LangGraph Engine

&#x20;                       │

&#x20;┌────────────────────────────────────────────┐

&#x20;│ Vision Analysis Agent                      │

&#x20;│ Location Intelligence Agent                │

&#x20;│ Duplicate Detection Agent                  │

&#x20;│ Community Verification Agent               │

&#x20;│ Impact Intelligence Agent                  │

&#x20;│ Department Routing Agent                   │

&#x20;│ SLA Monitoring Agent                       │

&#x20;│ Escalation Agent                           │

&#x20;│ Resolution Validation Agent                │

&#x20;│ Community Health Agent                     │

&#x20;│ Gamification Agent                         │

&#x20;│ Notification Agent                         │

&#x20;│ Analytics Agent                            │

&#x20;│ Community Insight Agent                    │

&#x20;└────────────────────────────────────────────┘

&#x20;                       │

&#x20;                       ▼

&#x20;                Firebase Firestore

&#x20;                       │

&#x20;                       ▼

&#x20;             Admin Command Center

```



\---



\# Project Structure



```

client/

server/

src/

components/

hooks/

store/

services/

agents/

graphs/

firebase/

```



\---



\# Installation



Clone repository



```bash

git clone https://github.com/<username>/community-hero-ai.git

```



Move into project



```bash

cd community-hero-ai

```



Install dependencies



```bash

npm install

```



Create environment file



```bash

cp .env.example .env

```



Run development server



```bash

npm run dev

```



\---



\# Environment Variables



```env

GEMINI\_API\_KEY=



FIREBASE\_API\_KEY=



FIREBASE\_PROJECT\_ID=



FIREBASE\_STORAGE\_BUCKET=



FIREBASE\_APP\_ID=



FIREBASE\_MESSAGING\_SENDER\_ID=



MAPBOX\_ACCESS\_TOKEN=



IMAGEKIT\_PUBLIC\_KEY=



IMAGEKIT\_PRIVATE\_KEY=



IMAGEKIT\_URL\_ENDPOINT=

```



\---



\# AI Agent Workflows



\### Issue Processing



```

Issue Created



↓



Vision Analysis



↓



Location Intelligence



↓



Duplicate Detection



↓



Impact Analysis



↓



Department Routing



↓



Firestore Update

```



\---



\### Resolution Validation



```

Officer Marks Resolved



↓



Notify Community



↓



Collect Verification



↓



Gemini Image Comparison



↓



Close OR Reopen

```



\---



\### SLA Monitoring



```

Background Scheduler



↓



Check Active Issues



↓



SLA Breached



↓



Escalate



↓



Notify Authorities

```



\---



\# Future Roadmap



\- Predictive Infrastructure Intelligence

\- Satellite Imagery Support

\- IoT Sensor Integration

\- Digital Twin Visualization

\- Multilingual Voice Reporting

\- Offline Reporting

\- AI Maintenance Forecasting

\- Smart City API Integrations



\---



\# Contributors



Developed as part of a national hackathon.



\---



\# License



MIT License



\---



\# Acknowledgements



Special thanks to:



\- Google Gemini

\- Firebase

\- LangGraph

\- Mapbox

\- ImageKit

\- Open Source Community



\---



\## Building Smarter Communities Through AI

