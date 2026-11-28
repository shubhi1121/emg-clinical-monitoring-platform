# AI Assisted Clinical Monitoring and EMG Analytics Platform

A web platform that brings patient records, vital signs and EMG (muscle) signals
together on one dashboard, with AI-generated summaries for decision support.

**Note:** This is an academic demo project. All patient data and EMG signals are
simulated. The AI summary is decision-support information only, it is NOT a
medical diagnosis.

## Features
- Login / Sign-up with **Supabase Authentication**
- Role-based access - Doctor, Physiotherapist, Researcher
  (Researcher sees anonymised patient IDs only, names are hidden)
- Patient list with status - Stable / Monitor / Needs Review
- Vitals display - heart rate, SpO2, blood pressure, temperature, respiratory rate
- Live EMG signal graph (simulated) with RMS, peak, mean frequency and activation values
- "Simulate Muscle Contraction" to see how the EMG signal changes
- AI summary generated from the patient's vitals and EMG data
- Offline mode simulation - data is queued locally and syncs when back online

## Tech Used
- HTML, CSS, JavaScript (no framework)
- Supabase (authentication)
- HTML5 Canvas for the EMG graph
- Hosted on Vercel

## How to Run
1. Create a project on [Supabase](https://supabase.com).
2. In Supabase, go to Project Settings -> API and copy the **Project URL** and
   the **anon public** key.
3. Paste both values in `config.js`.
4. (Optional) In Supabase Authentication settings, you can turn OFF
   "Confirm email" so users can log in immediately after sign-up.
5. Open `login.html` in a browser, or deploy the folder to Vercel / any static host.

## Files
- `login.html` - login and sign-up page
- `index.html` - main dashboard page
- `app.js` - dashboard logic (patients, EMG graph, AI summary, offline mode)
- `style.css` - all styling (light theme)
- `config.js` - Supabase URL and anon key

## Future Scope
- Connect a real EMG sensor (e.g. MyoWare) for live signals
- Store patient records in Supabase database tables
- Train an ML model for fatigue and tremor pattern detection
- Alerts for abnormal vitals
