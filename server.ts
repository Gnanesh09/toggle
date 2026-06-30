import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import path from 'path';
import http from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import ImageKit from 'imagekit';
import multer from 'multer';

// Use memory storage for temporary file holding if we need to process uploads directly,
// but since we're using ImageKit, the frontend will upload directly to ImageKit using their SDK.
// We only need to provide the authentication parameters for ImageKit from the backend.

import { orchestratorApp } from './server/agents/orchestrator';

async function startServer() {
  const app = express();
  const PORT = 3000;
  const server = http.createServer(app);

  const wss = new WebSocketServer({ server });

  interface UserLocation {
    userId: string;
    userName: string;
    userAvatar?: string;
    lat: number;
    lng: number;
    updatedAt: number;
  }

  const activeUsers = new Map<string, UserLocation>();

  wss.on('connection', (ws) => {
    console.log('New WebSocket connection established');

    ws.send(JSON.stringify({
      type: 'init_locations',
      users: Array.from(activeUsers.values())
    }));

    ws.on('message', (message: string) => {
      try {
        const data = JSON.parse(message);
        
        if (data.type === 'update_location') {
          const { userId, userName, userAvatar, lat, lng } = data;
          if (userId && lat !== undefined && lng !== undefined) {
            const updatedUser: UserLocation = {
              userId,
              userName: userName || 'Anonymous Citizen',
              userAvatar,
              lat,
              lng,
              updatedAt: Date.now()
            };
            activeUsers.set(userId, updatedUser);

            const broadcastData = JSON.stringify({
              type: 'user_location_updated',
              user: updatedUser
            });

            wss.clients.forEach((client) => {
              if (client !== ws && client.readyState === WebSocket.OPEN) {
                client.send(broadcastData);
              }
            });
          }
        }
      } catch (err) {
        console.error('Error handling WS message:', err);
      }
    });

    ws.on('close', () => {
      console.log('WebSocket connection closed');
    });
  });

  setInterval(() => {
    const now = Date.now();
    let changed = false;
    activeUsers.forEach((user, userId) => {
      if (now - user.updatedAt > 30000) {
        activeUsers.delete(userId);
        changed = true;
      }
    });

    if (changed) {
      const broadcastData = JSON.stringify({
        type: 'init_locations',
        users: Array.from(activeUsers.values())
      });
      wss.clients.forEach((client) => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(broadcastData);
        }
      });
    }
  }, 10000);

  app.use(express.json({ limit: '50mb' }));

  app.post('/api/orchestrate', async (req, res) => {
    try {
      const { issueId, description, imageUrl, lat, lng, reporterId } = req.body;
      if (!issueId) {
        return res.status(400).json({ error: 'issueId is required' });
      }

      const initialState = {
        issueId,
        description: description || '',
        imageUrl: imageUrl || '',
        lat: lat || 0,
        lng: lng || 0,
        reporterId: reporterId || 'unknown'
      };

      const finalState = await orchestratorApp.invoke(initialState, { configurable: { thread_id: issueId } });
      
      // Send response
      res.json(finalState);
    } catch (error) {
      console.error('Orchestration error:', error);
      res.status(500).json({ error: 'Failed to orchestrate issue' });
    }
  });

  // --- Background Tasks Simulation ---
  // In a real production system, this would be handled by Cloud Scheduler or a worker queue
  if (process.env.NODE_ENV !== "production") {
    console.log("Starting background workflow orchestrators...");
    setInterval(async () => {
      try {
        const { slaMonitoringGraph, analyticsGraph } = await import('./server/agents/orchestrator.js');
        // Run SLA check
        console.log("Running scheduled SLA Monitor Graph...");
        await slaMonitoringGraph.invoke({ timestamp: Date.now() }, { configurable: { thread_id: `sla-${Date.now()}` } });
        
        // Run Analytics check
        console.log("Running scheduled Analytics Graph...");
        await analyticsGraph.invoke({ timestamp: Date.now() }, { configurable: { thread_id: `analytics-${Date.now()}` } });
      } catch (e) {
        console.error("Background task error:", e);
      }
    }, 5 * 60 * 1000); // Every 5 minutes
  }

  // --- ImageKit Authentication Endpoint ---
  app.get('/api/imagekit/auth', (req, res) => {
    try {
      if (!process.env.IMAGEKIT_PUBLIC_KEY || !process.env.IMAGEKIT_PRIVATE_KEY || !process.env.IMAGEKIT_URL_ENDPOINT) {
        return res.status(500).json({ error: 'ImageKit credentials not configured.' });
      }

      const imagekit = new ImageKit({
        publicKey: process.env.IMAGEKIT_PUBLIC_KEY,
        privateKey: process.env.IMAGEKIT_PRIVATE_KEY,
        urlEndpoint: process.env.IMAGEKIT_URL_ENDPOINT,
      });

      const authenticationParameters = imagekit.getAuthenticationParameters();
      res.json(authenticationParameters);
    } catch (error) {
      console.error('ImageKit auth error:', error);
      res.status(500).json({ error: 'Failed to generate ImageKit auth params' });
    }
  });

  // --- ImageKit Authenticated Upload Endpoint ---
  app.post('/api/upload', async (req, res) => {
    try {
      if (!process.env.IMAGEKIT_PUBLIC_KEY || !process.env.IMAGEKIT_PRIVATE_KEY || !process.env.IMAGEKIT_URL_ENDPOINT) {
        return res.status(500).json({ error: 'ImageKit credentials not configured.' });
      }

      const imagekit = new ImageKit({
        publicKey: process.env.IMAGEKIT_PUBLIC_KEY,
        privateKey: process.env.IMAGEKIT_PRIVATE_KEY,
        urlEndpoint: process.env.IMAGEKIT_URL_ENDPOINT,
      });

      const { file, fileName } = req.body;
      if (!file || !fileName) {
         return res.status(400).json({ error: 'File and fileName are required' });
      }

      const uploadResult = await imagekit.upload({
        file: file, // base64 string or url
        fileName: fileName,
      });

      res.json({ url: uploadResult.url });
    } catch (error) {
      console.error('Upload error:', error);
      res.status(500).json({ error: 'Failed to upload image' });
    }
  });

  // --- Helper to provide rule-based backup analysis if Gemini is offline/overloaded ---
  function getFallbackAnalysis(textDescription?: string) {
    const desc = (textDescription || '').toLowerCase();
    let category = 'Other';
    let title = 'Civic Issue Reported';
    let department = 'Public Works';
    let severity = 4;
    let priority = 'Medium';
    let descriptionText = textDescription || "A civic issue has been reported by a community member for resolution.";

    if (desc.includes('pothole') || desc.includes('road') || desc.includes('asphalt') || desc.includes('street')) {
      category = 'Road Damage';
      title = 'Pothole or Road Damage detected';
      department = 'Transportation & Streets';
      severity = 6;
      priority = 'High';
    } else if (desc.includes('water') || desc.includes('leak') || desc.includes('pipe') || desc.includes('flood')) {
      category = 'Water Leakage';
      title = 'Water Leakage or Pipe Burst';
      department = 'Water & Sewer Authority';
      severity = 7;
      priority = 'High';
    } else if (desc.includes('trash') || desc.includes('garbage') || desc.includes('waste') || desc.includes('rubbish')) {
      category = 'Garbage';
      title = 'Accumulated Garbage or Waste';
      department = 'Sanitation & Environment';
      severity = 3;
      priority = 'Low';
    } else if (desc.includes('light') || desc.includes('dark') || desc.includes('lamp') || desc.includes('street light')) {
      category = 'Streetlight';
      title = 'Broken or Flickering Streetlight';
      department = 'Electrical & Lighting';
      severity = 4;
      priority = 'Medium';
    } else if (desc.includes('drain') || desc.includes('sewer') || desc.includes('clog')) {
      category = 'Drainage';
      title = 'Clogged Drain or Sewer Issue';
      department = 'Water & Sewer Authority';
      severity = 6;
      priority = 'High';
    } else if (desc.includes('dump') || desc.includes('illegal')) {
      category = 'Illegal Dumping';
      title = 'Illegal Dumping Site';
      department = 'Code Enforcement';
      severity = 5;
      priority = 'Medium';
    } else if (desc.includes('safety') || desc.includes('danger') || desc.includes('hazard')) {
      category = 'Public Safety';
      title = 'Public Safety Hazard';
      department = 'Emergency Services';
      severity = 8;
      priority = 'Critical';
    }

    return {
      title,
      description: descriptionText,
      category,
      severity,
      confidenceScore: 75,
      suggestedDepartment: department,
      estimatedImpact: "Potential disruption to local residents and traffic flow.",
      estimatedPriority: priority,
      estimatedCost: "$$",
      estimatedRepairTime: "3-5 business days"
    };
  }

  // --- Gemini API Endpoint for analyzing issues ---
  app.post('/api/analyze-issue', async (req, res) => {
    const { imageUrl, textDescription, location } = req.body;
    
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        console.warn('Gemini API key is not configured. Falling back to rule-based analysis.');
        return res.json(getFallbackAnalysis(textDescription));
      }

      const ai = new GoogleGenAI({ apiKey });

      let inlineData = null;
      if (imageUrl) {
        try {
          const imageResponse = await fetch(imageUrl);
          const arrayBuffer = await imageResponse.arrayBuffer();
          const buffer = Buffer.from(arrayBuffer);
          const mimeType = imageResponse.headers.get('content-type') || 'image/jpeg';
          
          inlineData = {
            data: buffer.toString('base64'),
            mimeType: mimeType,
          };
        } catch (fetchErr) {
          console.error('Failed to fetch image from ImageKit for Gemini processing:', fetchErr);
          // Continue without image data if fetching fails
        }
      }

      const prompt = `
        You are an AI assistant for "Community Hero", a smart city civic action social network.
        Analyze the following civic issue report based on the provided image (if any) and description: "${textDescription || 'No description provided.'}".
        Location context: ${JSON.stringify(location || 'Unknown')}.
        
        Please classify and analyze this issue. Return your response ONLY as a JSON object with the following fields:
        - title: A short, descriptive title for the issue.
        - description: A detailed description of what you observe.
        - category: One of ["Road Damage", "Water Leakage", "Garbage", "Streetlight", "Drainage", "Illegal Dumping", "Broken Infrastructure", "Public Safety", "Other"].
        - severity: A number from 1 to 10 (1 = minor, 10 = critical danger).
        - confidenceScore: A number from 0 to 100 representing your confidence in this analysis.
        - suggestedDepartment: The most relevant municipal department to handle this (e.g., "Public Works", "Sanitation", "Water Authority", etc.).
        - estimatedImpact: A brief text describing the potential impact on the community.
        - estimatedPriority: One of ["Low", "Medium", "High", "Critical"].
        - estimatedCost: A brief text estimating repair cost scale (e.g., "$", "$$", "$$$", or descriptive like "Low cost", "High cost").
        - estimatedRepairTime: A brief text estimating the time to resolve (e.g., "1-2 days", "Weeks", etc.).
        
        Ensure the output is valid JSON without any markdown formatting wrappers.
      `;

      const requestContents = [];
      if (inlineData) {
        requestContents.push({ inlineData });
      }
      requestContents.push(prompt);

      // We try models in priority sequence: gemini-2.5-flash -> gemini-2.5-pro -> gemini-2.0-flash
      const modelsToTry = ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.0-flash'];
      let responseText = '';
      let successfulModel = '';

      for (const modelName of modelsToTry) {
        try {
          console.log(`Attempting Gemini analysis with model: ${modelName}`);
          const response = await ai.models.generateContent({
            model: modelName,
            contents: requestContents,
            config: {
              responseMimeType: 'application/json'
            }
          });
          
          if (response && response.text) {
            responseText = response.text.trim();
            successfulModel = modelName;
            console.log(`Successfully generated content with ${modelName}`);
            break; // Stop trying other models
          }
        } catch (modelErr: any) {
          console.warn(`Model ${modelName} failed or unavailable:`, modelErr.message || modelErr);
        }
      }

      // If all API calls fail, gracefully return rule-based backup
      if (!responseText) {
        console.warn('All Gemini models failed or returned empty. Falling back to rule-based backup.');
        return res.json(getFallbackAnalysis(textDescription));
      }
      
      // Clean up markdown block if present
      if (responseText.startsWith('```json')) {
        responseText = responseText.substring(7, responseText.length - 3).trim();
      } else if (responseText.startsWith('```')) {
        responseText = responseText.substring(3, responseText.length - 3).trim();
      }
      
      const analysisData = JSON.parse(responseText);
      res.json(analysisData);
    } catch (error) {
      console.error('Error during analysis, serving fallback analysis data:', error);
      res.json(getFallbackAnalysis(textDescription));
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
