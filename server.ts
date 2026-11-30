import express from "express";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import { config as loadEnv } from "dotenv";
import multer from "multer";

// PDF text extraction — inline implementation without dynamic import
async function extractPdfText(buffer: Buffer): Promise<string> {
  try {
    // Try to extract text using simple PDF parsing
    const text = buffer.toString("latin1");
    // Extract readable text from PDF binary
    const textMatches = text.match(/\(([^)]+)\)/g) || [];
    const extracted = textMatches
      .map(m => m.slice(1, -1))
      .filter(t => t.length > 2 && /[a-zA-Z]/.test(t))
      .join(" ")
      .replace(/\\n/g, "\n")
      .replace(/\\t/g, " ")
      .trim();
    
    if (extracted.length > 100) return extracted;
    
    // Fallback: try UTF-8 stream extraction
    const utf8 = buffer.toString("utf8");
    const streamMatches = utf8.match(/stream[\s\S]*?endstream/g) || [];
    const streamText = streamMatches
      .map(s => s.replace(/stream|endstream/g, ""))
      .join(" ")
      .replace(/[^\x20-\x7E\n]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    
    return streamText.length > 50 ? streamText : "Could not extract text from this PDF. Please paste the resume text manually.";
  } catch {
    return "Could not extract text from this PDF. Please paste the resume text manually.";
  }
}
import { Groq } from "groq-sdk";
import { createServer as createViteServer } from "vite";

// Load .env file
loadEnv();

// Define Database file path
const DB_PATH = path.join(process.cwd(), "server-db.json");

// Secret for signing JWT-like secure session tokens
const configuredSecret = process.env.JWT_SECRET?.trim();
if (process.env.NODE_ENV === "production" && (!configuredSecret || configuredSecret.length < 32 || configuredSecret === "binaryhire_default_secure_jwt_secret_key_2026")) {
  throw new Error("Set JWT_SECRET to a random secret of at least 32 characters before starting production.");
}
const JWT_SECRET = configuredSecret || crypto.randomBytes(32).toString("hex");

// Initialize Groq API Client
const GROQ_API_KEY = process.env.GROQ_API_KEY;
let groq: Groq | null = null;

if (GROQ_API_KEY && GROQ_API_KEY !== "YOUR_GROQ_API_KEY") {
  try {
    groq = new Groq({ apiKey: GROQ_API_KEY });
    console.log("Groq client successfully initialized server-side.");
  } catch (err) {
    console.error("Failed to initialize Groq client:", err);
  }
} else {
  console.log("No GROQ_API_KEY detected. Running AI features in demo mock mode.");
}

// Interfaces for our DB store
interface DBStructure {
  users: any[];
  jobs: any[];
  candidates: any[];
  logs: any[];
}

// Create initial Seed Data if DB doesn't exist
const INITIAL_SEED: DBStructure = {
  users: process.env.NODE_ENV === "production" ? [] : [
    {
      id: "user-admin-1",
      email: "aryan45sandilya@gmail.com",
      name: "Aryan Sandilya",
      passwordHash: crypto.pbkdf2Sync("password123", "default-salt", 1000, 64, "sha512").toString("hex"),
      salt: "default-salt",
      role: "Admin",
      department: "Recruitment Leadership",
      avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=120",
      createdAt: new Date().toISOString(),
    },
    {
      id: "user-rec-1",
      email: "recruiter@binaryhire.co",
      name: "Sarah Jenkins",
      passwordHash: crypto.pbkdf2Sync("password123", "default-salt", 1000, 64, "sha512").toString("hex"),
      salt: "default-salt",
      role: "Recruiter",
      department: "Tech Sourcing",
      avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=120",
      createdAt: new Date().toISOString(),
    },
  ],
  jobs: [
    {
      id: "job-1",
      title: "Staff Product Designer",
      department: "Design",
      employmentType: "Full-time",
      salaryRange: "$140,000 - $180,000",
      description: "We are seeking a Staff Product Designer to champion our design system, design zero-to-one developer workflows, and guide junior designers. You will partner with product management and engineering leaders to establish our long-term product vision.",
      requiredSkills: ["Figma", "Design Systems", "Prototyping", "User Research", "Interaction Design"],
      hiringManager: "Marcus Vance",
      vacancies: 1,
      status: "Active",
      location: "New York, NY (Hybrid)",
      experienceRequired: "8+ years",
      createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: "job-2",
      title: "Senior Full Stack Engineer",
      department: "Engineering",
      employmentType: "Remote",
      salaryRange: "$150,000 - $195,000",
      description: "Looking for an expert Full Stack Engineer experienced with React 19, TypeScript, Express, and distributed Node architectures. This role involves engineering reliable visual canvas tooling, robust background queuing networks, and low-latency database queries.",
      requiredSkills: ["React", "TypeScript", "Node.js", "PostgreSQL", "Docker", "Tailwind CSS"],
      hiringManager: "Elena Rostova",
      vacancies: 2,
      status: "Active",
      location: "San Francisco, CA (Remote)",
      experienceRequired: "6+ years",
      createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: "job-3",
      title: "AI & LLM Research Scientist",
      department: "Research",
      employmentType: "Full-time",
      salaryRange: "$190,000 - $250,000",
      description: "You will push the boundaries of retrieval architectures, multi-agent frameworks, and high-performance instruction tuning. Experience building robust evaluation rigs and fine-tuning Gemini/OpenSource foundational models is a key differentiator.",
      requiredSkills: ["PyTorch", "Python", "Transformers", "LLMs", "RAG", "Agentic Systems"],
      hiringManager: "Dr. Sandeep Nair",
      vacancies: 1,
      status: "Active",
      location: "San Francisco, CA (On-site)",
      experienceRequired: "5+ years",
      createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    },
  ],
  candidates: [
    {
      id: "cand-1",
      name: "Clara Montgomery",
      email: "clara.mont@gmail.com",
      phone: "+1 (555) 489-3011",
      experience: 9,
      skills: ["Figma", "Design Systems", "Prototyping", "User Research", "Tailwind CSS"],
      currentCompany: "Atlassian",
      currentSalary: "$152,000",
      expectedSalary: "$175,000",
      noticePeriod: 30,
      resumeText: "SUMMARY\nLead Product Designer with 9+ years of experience leading complex enterprise software transformations at Atlassian and InVision. Specializes in advanced multi-platform design systems, interaction design, and iterative research rigs.\n\nEXPERIENCE\n- Lead Product Designer @ Atlassian (2021 - Present):\nSpearheaded a complete redesign of Jira's collaboration board, lifting weekly user retention by 22%. Scaled Atlas DS to 150+ engineers.\n- Senior UX Designer @ InVision (2018 - 2021):\nDelivered state-of-the-art visual tooling workflows.\n\nEDUCATION\nBFA in Communication Design — Carnegie Mellon University.",
      linkedIn: "linkedin.com/in/clara-montgomery",
      gitHub: "github.com/claramont",
      portfolio: "claramontgomery.design",
      notes: "Clara has exceptional systems thinking. Her design portfolio shows premium editorial aesthetics, brilliant grid discipline, and extremely tight layouts.",
      applicationStatus: "Applied",
      recruiterId: "user-admin-1",
      recruiterName: "Aryan Sandilya",
      isFavorite: true,
      createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: "cand-2",
      name: "Raymond Chen",
      email: "ray.chen.dev@outlook.com",
      phone: "+1 (555) 309-8812",
      experience: 7,
      skills: ["React", "TypeScript", "Node.js", "PostgreSQL", "Docker", "Tailwind CSS"],
      currentCompany: "Vercel",
      currentSalary: "$165,000",
      expectedSalary: "$185,000",
      noticePeriod: 0,
      resumeText: "SUMMARY\nSenior Frontend & Full Stack Engineer with 7 years of expertise. Former Vercel and Gatsby engineer. Passionate about web performance, design systems integration, serverless runtimes, and developer tooling.\n\nEXPERIENCE\n- Senior Software Engineer @ Vercel (2022 - Present):\nOptimized dev server telemetry, reducing cold start compilation times by 40%. Implemented UI foundations for Next.js app router dashboards.\n- Core Engineer @ Gatsby (2019 - 2022):\nMaintained build-time image optimization plugins.\n\nEDUCATION\nBS in Computer Science — Stanford University.",
      linkedIn: "linkedin.com/in/raymondchen",
      gitHub: "github.com/raychen-dev",
      portfolio: "raychen.dev",
      notes: "Incredible technical depth. Answered all systems design questions with perfect precision. Immediate availability (0 days notice).",
      applicationStatus: "Interviewing",
      interviewDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
      recruiterId: "user-admin-1",
      recruiterName: "Aryan Sandilya",
      isFavorite: false,
      createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: "cand-3",
      name: "Dr. Aris Thorne",
      email: "aris.thorne@deepmind-alumni.org",
      phone: "+1 (415) 880-9921",
      experience: 6,
      skills: ["PyTorch", "Python", "Transformers", "LLMs", "RAG", "Agentic Systems", "Fine-tuning"],
      currentCompany: "Google DeepMind",
      currentSalary: "$210,000",
      expectedSalary: "$240,000",
      noticePeriod: 14,
      resumeText: "SUMMARY\nPh.D. in Machine Learning from MIT. Research Scientist specializing in reasoning-capable model alignments, RLHF architectures, multi-agent cooperative networks, and optimal caching for high-throughput LLM pipelines.\n\nEXPERIENCE\n- Research Scientist @ Google DeepMind (2021 - Present):\nCo-authored papers on instruction-tuning reasoning architectures. Trained 10B+ parameter alignment models reducing hallucinations by 18%.\n- AI Researcher @ OpenAI (2019 - 2021):\nDeveloped model-based RAG eval architectures.",
      linkedIn: "linkedin.com/in/aris-thorne",
      gitHub: "github.com/aris-thorne",
      notes: "Absolute elite candidate. He possesses the theoretical excellence of MIT research matched with solid engineering output. Highly motivated to build real agentic products.",
      applicationStatus: "Offered",
      recruiterId: "user-rec-1",
      recruiterName: "Sarah Jenkins",
      isFavorite: true,
      createdAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
    },
  ],
  logs: [
    {
      id: "log-1",
      userId: "user-admin-1",
      userName: "Aryan Sandilya",
      action: "Created Staff Product Designer role",
      targetType: "Job",
      targetName: "Staff Product Designer",
      timestamp: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: "log-2",
      userId: "user-admin-1",
      userName: "Aryan Sandilya",
      action: "Sourced Candidate Clara Montgomery",
      targetType: "Candidate",
      targetName: "Clara Montgomery",
      timestamp: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    },
  ],
};

// Safe DB reading/writing
function getDB(): DBStructure {
  if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(DB_PATH, JSON.stringify(INITIAL_SEED, null, 2), "utf-8");
    return INITIAL_SEED;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, "utf-8");
    return JSON.parse(raw);
  } catch (err) {
    console.error("Could not read database file; refusing to replace existing data.", err);
    throw new Error("Database is unavailable");
  }
}

function saveDB(data: DBStructure) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), "utf-8");
}

// Log actions dynamically
function addLog(userId: string, userName: string, action: string, targetType: any, targetName: string) {
  const db = getDB();
  const newLog = {
    id: `log-${Date.now()}`,
    userId,
    userName,
    action,
    targetType,
    targetName,
    timestamp: new Date().toISOString(),
  };
  db.logs.unshift(newLog);
  // Keep logs capped at 100
  if (db.logs.length > 100) {
    db.logs = db.logs.slice(0, 100);
  }
  saveDB(db);
}

// Setup Express
const app = express();
const PORT = Number(process.env.PORT || 3000);
if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) throw new Error("PORT must be an integer between 1 and 65535");

// Multer — memory storage for PDF parsing (no disk write needed)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === "application/pdf") {
      cb(null, true);
    } else {
      cb(new Error("Only PDF files are allowed"));
    }
  },
});

app.use(express.json());

// Token generator & validator
function generateToken(user: any): string {
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const payload = Buffer.from(
    JSON.stringify({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      department: user.department,
      avatar: user.avatar,
      exp: Math.floor(Date.now() / 1000) + 24 * 60 * 60, // 24 hours
    })
  ).toString("base64url");

  const hmac = crypto.createHmac("sha256", JWT_SECRET);
  hmac.update(`${header}.${payload}`);
  const signature = hmac.digest("base64url");

  return `${header}.${payload}.${signature}`;
}

function verifyToken(token: string): any {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;

  const [headerB64, payloadB64, signature] = parts;
  
  // Verify signature
  const hmac = crypto.createHmac("sha256", JWT_SECRET);
  hmac.update(`${headerB64}.${payloadB64}`);
  const expectedSignature = hmac.digest("base64url");

  const received = Buffer.from(signature);
  const expected = Buffer.from(expectedSignature);
  if (received.length !== expected.length || !crypto.timingSafeEqual(received, expected)) return null;

  try {
    const payload = JSON.parse(Buffer.from(payloadB64, "base64url").toString());
    if (typeof payload.id !== "string" || typeof payload.exp !== "number" || !Number.isFinite(payload.exp) || Math.floor(Date.now() / 1000) >= payload.exp) {
      return null; // expired
    }
    return payload;
  } catch {
    return null;
  }
}

// Middleware: Authenticate Request
function authenticate(req: any, res: any, next: any) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Unauthorized access token" });
  }
  const token = authHeader.split(" ")[1];
  const decoded = verifyToken(token);
  if (!decoded) {
    return res.status(401).json({ error: "Invalid or expired session token" });
  }
  const user = getDB().users.find((entry) => entry.id === decoded.id);
  if (!user) return res.status(401).json({ error: "Account no longer exists" });
  req.user = { id: user.id, name: user.name, email: user.email, role: user.role };
  next();
}

function requireRole(...roles: string[]) {
  return (req: any, res: any, next: any) => {
    if (!roles.includes(req.user.role)) return res.status(403).json({ error: "Permission denied" });
    next();
  };
}

function canManageCandidate(user: any, candidate: any) {
  return user.role === "Admin" || (user.role === "Recruiter" && candidate.recruiterId === user.id);
}

// ================= AUTH ENDPOINTS =================

app.post("/api/auth/register", (req, res) => {
  const { email, password, name, department } = req.body;
  if (typeof email !== "string" || typeof password !== "string" || typeof name !== "string" || password.length < 12 || password.length > 128 || !email.includes("@") || !name.trim()) {
    return res.status(400).json({ error: "Enter a name, email and password containing 12 to 128 characters" });
  }

  const db = getDB();
  const existing = db.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  if (existing) {
    return res.status(400).json({ error: "User with this email already exists" });
  }

  const salt = crypto.randomBytes(16).toString("hex");
  const passwordHash = crypto.scryptSync(password, salt, 64).toString("hex");

  const newUser = {
    id: `user-${Date.now()}`,
    email: email.toLowerCase(),
    name,
    passwordHash,
    salt,
    passwordAlgorithm: "scrypt",
    role: "Recruiter",
    department: department || "General HR",
    avatar: `https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=120`,
    createdAt: new Date().toISOString(),
  };

  db.users.push(newUser);
  saveDB(db);

  addLog(newUser.id, newUser.name, "Registered a new account", "Auth", newUser.name);

  const token = generateToken(newUser);
  const { passwordHash: _, salt: __, ...userResponse } = newUser;

  res.status(201).json({ token, user: userResponse });
});

app.post("/api/auth/login", (req, res) => {
  const { email, password } = req.body;
  if (typeof email !== "string" || typeof password !== "string" || !email || !password || password.length > 128) {
    return res.status(400).json({ error: "Email and password are required" });
  }

  const db = getDB();
  const user = db.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  if (!user) {
    return res.status(401).json({ error: "Invalid email or password combination" });
  }

  if (process.env.NODE_ENV === "production" && user.salt === "default-salt") {
    return res.status(401).json({ error: "Demo accounts are disabled in production" });
  }
  const hash = user.passwordAlgorithm === "scrypt"
    ? crypto.scryptSync(password, user.salt, 64).toString("hex")
    : crypto.pbkdf2Sync(password, user.salt, 1000, 64, "sha512").toString("hex");
  if (hash !== user.passwordHash) {
    return res.status(401).json({ error: "Invalid email or password combination" });
  }

  const token = generateToken(user);
  const { passwordHash: _, salt: __, ...userResponse } = user;

  addLog(user.id, user.name, "Successfully logged in", "Auth", user.name);

  res.json({ token, user: userResponse });
});

app.get("/api/auth/me", authenticate, (req: any, res) => {
  const db = getDB();
  const user = db.users.find((u) => u.id === req.user.id);
  if (!user) {
    return res.status(404).json({ error: "User profile not found" });
  }
  const { passwordHash: _, salt: __, ...userResponse } = user;
  res.json(userResponse);
});

app.put("/api/auth/settings", authenticate, (req: any, res) => {
  const { name, department, password, avatar } = req.body;
  const db = getDB();
  const userIdx = db.users.findIndex((u) => u.id === req.user.id);
  if (userIdx === -1) {
    return res.status(404).json({ error: "User session not found" });
  }

  const user = db.users[userIdx];
  if (name) user.name = name;
  if (department) user.department = department;
  if (avatar) user.avatar = avatar;

  if (password && (typeof password !== "string" || password.length < 12 || password.length > 128)) {
    return res.status(400).json({ error: "Password must contain 12 to 128 characters" });
  }
  if (password) {
    const salt = crypto.randomBytes(16).toString("hex");
    user.salt = salt;
    user.passwordHash = crypto.scryptSync(password, salt, 64).toString("hex");
    user.passwordAlgorithm = "scrypt";
  }

  db.users[userIdx] = user;
  saveDB(db);

  addLog(user.id, user.name, "Updated security and account settings", "Auth", user.name);

  const token = generateToken(user);
  const { passwordHash: _, salt: __, ...userResponse } = user;

  res.json({ token, user: userResponse });
});

// ================= JOB ROLE ENDPOINTS =================

app.get("/api/jobs", (req, res) => {
  const db = getDB();
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 0; // 0 = all
  if (limit === 0) return res.json(db.jobs);
  const start = (page - 1) * limit;
  const paginated = db.jobs.slice(start, start + limit);
  res.json({
    data: paginated,
    total: db.jobs.length,
    page,
    limit,
    totalPages: Math.ceil(db.jobs.length / limit),
  });
});

app.post("/api/jobs", authenticate, requireRole("Admin"), (req: any, res) => {
  const { title, department, employmentType, salaryRange, description, requiredSkills, hiringManager, vacancies, status, location, experienceRequired } = req.body;
  if (!title || !department || !employmentType) {
    return res.status(400).json({ error: "Missing core job role information" });
  }

  const db = getDB();
  const newJob = {
    id: `job-${Date.now()}`,
    title,
    department,
    employmentType,
    salaryRange: salaryRange || "Negotiable",
    description: description || "No description provided.",
    requiredSkills: Array.isArray(requiredSkills) ? requiredSkills : [],
    hiringManager: hiringManager || "Unassigned",
    vacancies: Number(vacancies) || 1,
    status: status || "Active",
    location: location || "Remote",
    experienceRequired: experienceRequired || "Any experience level",
    createdAt: new Date().toISOString(),
  };

  db.jobs.unshift(newJob);
  saveDB(db);

  addLog(req.user.id, req.user.name, `Published new role: ${title}`, "Job", title);

  res.status(201).json(newJob);
});

app.put("/api/jobs/:id", authenticate, requireRole("Admin"), (req: any, res) => {
  const db = getDB();
  const index = db.jobs.findIndex((j) => j.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: "Job role not found" });

  const updatedJob = { ...db.jobs[index], ...req.body, id: db.jobs[index].id, createdAt: db.jobs[index].createdAt };
  db.jobs[index] = updatedJob;
  saveDB(db);

  addLog(req.user.id, req.user.name, `Modified role: ${updatedJob.title}`, "Job", updatedJob.title);

  res.json(updatedJob);
});

app.delete("/api/jobs/:id", authenticate, requireRole("Admin"), (req: any, res) => {
  const db = getDB();
  const index = db.jobs.findIndex((j) => j.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: "Job role not found" });

  const jobName = db.jobs[index].title;
  db.jobs.splice(index, 1);
  saveDB(db);

  addLog(req.user.id, req.user.name, `Removed role: ${jobName}`, "Job", jobName);

  res.json({ success: true, message: "Job successfully removed" });
});

// ================= CANDIDATE ENDPOINTS =================

app.get("/api/candidates", authenticate, (req: any, res) => {
  const db = getDB();
  const candidates = req.user.role === "Recruiter" ? db.candidates.filter((c) => c.recruiterId === req.user.id) : db.candidates;
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 0; // 0 = all
  if (limit === 0) return res.json(candidates);
  const start = (page - 1) * limit;
  const paginated = candidates.slice(start, start + limit);
  res.json({
    data: paginated,
    total: candidates.length,
    page,
    limit,
    totalPages: Math.ceil(candidates.length / limit),
  });
});

app.post("/api/candidates", authenticate, requireRole("Admin", "Recruiter"), (req: any, res) => {
  const { name, email, phone, experience, skills, currentCompany, currentSalary, expectedSalary, noticePeriod, resumeText, linkedIn, gitHub, portfolio, notes, applicationStatus, interviewDate } = req.body;
  
  if (!name || !email) {
    return res.status(400).json({ error: "Candidate name and email are strictly required" });
  }

  const db = getDB();
  const newCandidate = {
    id: `cand-${Date.now()}`,
    name,
    email,
    phone: phone || "",
    experience: Number(experience) || 0,
    skills: Array.isArray(skills) ? skills : [],
    currentCompany: currentCompany || "Unemployed / Freelance",
    currentSalary: currentSalary || "N/A",
    expectedSalary: expectedSalary || "Negotiable",
    noticePeriod: Number(noticePeriod) || 0,
    resumeText: resumeText || "",
    linkedIn: linkedIn || "",
    gitHub: gitHub || "",
    portfolio: portfolio || "",
    notes: notes || "",
    applicationStatus: applicationStatus || "Applied",
    interviewDate: interviewDate || undefined,
    recruiterId: req.user.id,
    recruiterName: req.user.name,
    isFavorite: false,
    createdAt: new Date().toISOString(),
  };

  db.candidates.unshift(newCandidate);
  saveDB(db);

  addLog(req.user.id, req.user.name, `Sourced Candidate: ${name}`, "Candidate", name);

  res.status(201).json(newCandidate);
});

app.put("/api/candidates/:id", authenticate, requireRole("Admin", "Recruiter"), (req: any, res) => {
  const db = getDB();
  const index = db.candidates.findIndex((c) => c.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: "Candidate profile not found" });
  if (!canManageCandidate(req.user, db.candidates[index])) return res.status(403).json({ error: "Permission denied" });

  const currentStatus = db.candidates[index].applicationStatus;
  const newStatus = req.body.applicationStatus;

  const existing = db.candidates[index];
  const updatedCandidate = { ...existing, ...req.body, id: existing.id,
    recruiterId: existing.recruiterId, recruiterName: existing.recruiterName, createdAt: existing.createdAt };
  db.candidates[index] = updatedCandidate;
  saveDB(db);

  let logMessage = `Updated profile of Candidate ${updatedCandidate.name}`;
  if (newStatus && currentStatus !== newStatus) {
    logMessage = `Advanced ${updatedCandidate.name} to [${newStatus}] status`;
  }

  addLog(req.user.id, req.user.name, logMessage, "Candidate", updatedCandidate.name);

  res.json(updatedCandidate);
});

app.delete("/api/candidates/:id", authenticate, requireRole("Admin", "Recruiter"), (req: any, res) => {
  const db = getDB();
  const index = db.candidates.findIndex((c) => c.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: "Candidate profile not found" });
  if (!canManageCandidate(req.user, db.candidates[index])) return res.status(403).json({ error: "Permission denied" });

  const candName = db.candidates[index].name;
  db.candidates.splice(index, 1);
  saveDB(db);

  addLog(req.user.id, req.user.name, `Removed Candidate: ${candName}`, "Candidate", candName);

  res.json({ success: true, message: "Candidate successfully deleted" });
});

app.post("/api/candidates/:id/favorite", authenticate, requireRole("Admin", "Recruiter"), (req: any, res) => {
  const db = getDB();
  const index = db.candidates.findIndex((c) => c.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: "Candidate profile not found" });
  if (!canManageCandidate(req.user, db.candidates[index])) return res.status(403).json({ error: "Permission denied" });

  db.candidates[index].isFavorite = !db.candidates[index].isFavorite;
  saveDB(db);

  const statusStr = db.candidates[index].isFavorite ? "starred as Favorite" : "removed from Favorites";
  addLog(req.user.id, req.user.name, `${statusStr}: ${db.candidates[index].name}`, "Candidate", db.candidates[index].name);

  res.json(db.candidates[index]);
});

app.get("/api/logs", authenticate, (req: any, res) => {
  const db = getDB();
  res.json(req.user.role === "Admin" ? db.logs : db.logs.filter((log) => log.userId === req.user.id));
});

// ================= RESUME UPLOAD ENDPOINT =================

app.post("/api/upload/resume", authenticate, requireRole("Admin", "Recruiter"), upload.single("resume"), async (req: any, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No PDF file uploaded" });
    }

    // Parse PDF buffer → extract text
    const extractedText = await extractPdfText(req.file.buffer);

    if (!extractedText || extractedText.length < 50) {
      return res.status(400).json({ error: "Could not extract readable text from this PDF. Try a text-based PDF (not scanned image)." });
    }

    res.json({
      success: true,
      text: extractedText,
      fileName: req.file.originalname,
    });
  } catch (err: any) {
    console.error("PDF parse error:", err);
    res.status(500).json({ error: "Failed to parse PDF. Make sure it's a valid text-based PDF." });
  }
});

// ================= AI CAPABILITIES (GEMINI) =================

// Smart Candidate Screening API
app.post("/api/ai/screen", authenticate, requireRole("Admin", "Recruiter"), async (req: any, res) => {
  const { candidateId, jobRoleId, customResume, customJobDescription } = req.body;
  const db = getDB();

  let candidateText = customResume || "";
  let jobText = customJobDescription || "";
  let candidateName = "Custom Applicant";
  let jobTitle = "Custom Role";

  if (candidateId) {
    const candidate = db.candidates.find((c) => c.id === candidateId);
    if (!candidate) return res.status(404).json({ error: "Candidate profile not found" });
    if (!canManageCandidate(req.user, candidate)) return res.status(403).json({ error: "Permission denied" });
    if (candidate) {
      candidateName = candidate.name;
      candidateText = `Name: ${candidate.name}\nExperience: ${candidate.experience} years\nSkills: ${candidate.skills.join(", ")}\nCurrent Salary: ${candidate.currentSalary}\nNotes: ${candidate.notes}\nResume Details:\n${candidate.resumeText}`;
    }
  }

  if (jobRoleId) {
    const job = db.jobs.find((j) => j.id === jobRoleId);
    if (job) {
      jobTitle = job.title;
      jobText = `Role Title: ${job.title}\nDepartment: ${job.department}\nRequirements: ${job.experienceRequired} experience\nRequired Skills: ${job.requiredSkills.join(", ")}\nRole Description: ${job.description}`;
    }
  }

  if (!candidateText || !jobText) {
    return res.status(400).json({ error: "Insufficient candidate resume details or job specifications to screen" });
  }

  addLog(req.user.id, req.user.name, `Triggered Smart AI Screening for ${candidateName} against ${jobTitle}`, "AI", candidateName);

  if (!groq) {
    // Mock fallback when GROQ_API_KEY is not set
    const mockScore = Math.floor(Math.random() * 30) + 65;
    const fitLevel = mockScore >= 85 ? "High" : mockScore >= 72 ? "Medium" : "Low";
    return res.json({
      candidateId,
      jobRoleId,
      matchScore: mockScore,
      fitLevel,
      summary: `[DEMO MODE - GROQ OFFLINE] ${candidateName} demonstrates a solid background relevant to the ${jobTitle} opening.`,
      pros: [
        "Highly relevant functional skills aligned with job requirements",
        "Exceptional communication skills reflected in resume summaries",
        "Experience in high-velocity product teams",
      ],
      cons: [
        "Slight mismatch in exact framework lifecycle timelines",
        "Could expand on technical systems scale numbers",
      ],
      recommendedQuestions: [
        "Could you elaborate on a challenging architecture decision you made?",
        "How do you organize collaboration between Product Designers and Engineers?",
      ],
      screenedAt: new Date().toISOString(),
    });
  }

  try {
    const prompt = `You are an elite, unbiased principal HR screener and recruiting systems architect.
Evaluate this Applicant against the Job Description.

APPLICANT INFO:
${candidateText}

JOB SPECIFICATION:
${jobText}

Respond with a strictly formatted JSON object matching the following TypeScript interface:
{
  "matchScore": number (0 to 100 representing job matching precision),
  "fitLevel": "High" | "Medium" | "Low",
  "summary": "A high-fidelity paragraphs evaluating technical credentials and communication alignment",
  "pros": string[] (3-4 highly specific strong technical or design points),
  "cons": string[] (1-2 constructive gap areas or alignment checks),
  "recommendedQuestions": string[] (2-3 targeted technical and situational questions for the interviewer)
}`;

    const completion = await groq!.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [
        {
          role: "system",
          content: "You are an elite, unbiased principal HR screener. Always respond with valid JSON only, no markdown or extra text.",
        },
        { role: "user", content: prompt },
      ],
      temperature: 0.3,
      max_tokens: 1024,
      response_format: { type: "json_object" },
    });

    const parsedResult = JSON.parse(completion.choices[0]?.message?.content || "{}");
    res.json({
      candidateId,
      jobRoleId,
      ...parsedResult,
      screenedAt: new Date().toISOString(),
    });
  } catch (err: any) {
    console.error("Groq Screening API Error:", err);
    res.status(500).json({ error: "Failed to generate AI screening recommendation", details: err.message });
  }
});

// Smart AI Pipeline Insights Dashboard Widget
app.post("/api/ai/insights", authenticate, async (req: any, res) => {
  const stored = getDB();
  const db = { ...stored, candidates: req.user.role === "Recruiter" ? stored.candidates.filter((c) => c.recruiterId === req.user.id) : stored.candidates };
  
  const totalCandidates = db.candidates.length;
  const interviewing = db.candidates.filter((c) => c.applicationStatus === "Interviewing").length;
  const offered = db.candidates.filter((c) => c.applicationStatus === "Offered").length;
  const activeJobs = db.jobs.filter((j) => j.status === "Active").length;

  if (!groq) {
    return res.json({
      insight: `Currently, you have **${activeJobs} active postings** attracting **${totalCandidates} total applicants**. **${interviewing} candidates** are moving through interviews. Prioritize interview scheduling feedback loops to expedite decisions on the **${offered} candidates** currently holding offers.`
    });
  }

  try {
    const pipelineData = {
      activeJobs,
      totalCandidates,
      interviewing,
      offered,
      jobs: db.jobs.map(j => ({ title: j.title, department: j.department })),
      candidatesStatus: db.candidates.map(c => ({ name: c.name, status: c.applicationStatus, exp: c.experience })),
    };

    const prompt = `You are a Chief Talent Officer and senior recruiting systems designer.
Analyse the current recruiting pipeline stats and output a 2-3 sentence highly strategic and actionable hiring insight/advice to display on the recruiting team's dashboard. Be concise, human, and professional (avoid robotic generic summaries).

Hiring Pipeline Data:
${JSON.stringify(pipelineData, null, 2)}`;

    const completion = await groq!.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [
        {
          role: "system",
          content: "You are a Chief Talent Officer. Give a concise 2-3 sentence strategic hiring insight. Be direct and actionable.",
        },
        { role: "user", content: prompt },
      ],
      temperature: 0.5,
      max_tokens: 256,
    });

    res.json({ insight: completion.choices[0]?.message?.content?.trim() || "Pipeline looking healthy and operational." });
  } catch (err) {
    res.json({ insight: "Pipeline analysis concluded: optimize notice period candidates to maximize current hiring velocities." });
  }
});

// ================= VITE ASSET MIDDLEWARE & APP BOOT =================

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`BinaryHire app starting on http://localhost:${PORT}`);
  });
}

startServer();
